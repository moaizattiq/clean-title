import { createHash, randomUUID } from "node:crypto";
import { and, asc, desc, eq, inArray, lt, ne, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { z } from "zod";
import { lock } from "@/db/lock";
import * as schema from "@/db/schema";
import { FIELD_NAMES, buildHouses } from "@/lib/rules/build-houses";
import { checkAnswer } from "@/lib/rules/check-decision";
import { describeEffect, sourceTrends } from "@/lib/rules/compare";
import { MAX_BYTES, applyMatches, isBroken, readCsv, type ColumnMatches, type RawRow } from "@/lib/rules/read-csv";
import { FIELDS, REQUIRED_FIELDS, type Decision, type Field } from "@/lib/rules/types";
import { suggestColumns } from "./ai-columns";

// Every function takes the signed-in user's id and uses it in every query.

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
export type User = { id: string; name: string; isDemo: boolean };
type Outcome<T = object> = ({ ok: true } & T) | { ok: false; message: string };
type ImportRecord = typeof schema.imports.$inferSelect;

const { imports, sourceRows, decisions } = schema;

/** Text from a visitor, safe to save and to show on one line. */
export const plainText = (text: string, maxLength: number) => text.replace(/\p{Cc}/gu, " ").trim().slice(0, maxLength);

type Saved = { ok: true; id: string; status: ImportRecord["status"] } | { ok: false; message: string; importId?: string };

/** Saves a file as a preview, or as "matching" when a person has to check its headings first. */
export async function saveImport(db: Db, user: User, fileName: string, text: string): Promise<Saved> {
  if (Buffer.byteLength(text) > MAX_BYTES) return { ok: false, message: "This file is over the 1 MB limit." };
  if (text.includes("\0")) return { ok: false, message: 'This is not a plain CSV file. Save it as "CSV UTF-8" and try again.' };
  const file = readCsv(text);
  if (!file.ok) return file;

  const { headings, matches, unknown, missing } = file;
  const id = randomUUID();
  const fingerprint = createHash("sha256").update(text).digest("hex");
  const rows = file.rows.map((raw, i) => ({ id: randomUUID(), importId: id, rowNumber: i + 1, raw }));
  const status = unknown.length > 0 || missing.length > 0 ? "matching" : "preview";

  const saved = await db.transaction(async (tx): Promise<Saved> => {
    await lock(tx, user.id);
    const twin = await tx.query.imports.findFirst({
      where: and(eq(imports.userId, user.id), eq(imports.fingerprint, fingerprint), ne(imports.status, "undone")),
    });
    if (twin?.status === "accepted") {
      return { ok: false, message: `This is the same file as "${twin.fileName}", which is already in your list.`, importId: twin.id };
    }
    if (twin) return { ok: true, id: twin.id, status: twin.status };

    const stats = status === "preview" ? scoreAlone({ id, fileName, matches }, rows) : null;
    await tx.insert(imports).values({ id, userId: user.id, fileName, fingerprint, headings, matches, status, stats, createdBy: user.name });
    for (let i = 0; i < rows.length; i += 1000) await tx.insert(sourceRows).values(rows.slice(i, i + 1000));
    return { ok: true, id, status };
  });

  // Asked only after the file is safely saved, because the AI can be slow or fail.
  if (saved.ok && saved.id === id && unknown.length > 0) {
    const free = FIELDS.filter((field) => !Object.values(matches).includes(field));
    const columns = unknown.map((heading) => ({ heading, samples: sampleValues(file.rows, heading) }));
    const suggestions = await suggestColumns(db, user.id, columns, free);
    await db.update(imports).set({ suggestions }).where(and(eq(imports.id, id), eq(imports.userId, user.id)));
  }
  return saved;
}

const columnChoices = z.record(z.string(), z.enum(FIELDS).nullable());

/** Saves the headings a person checked, then scores the file. */
export async function confirmColumns(db: Db, userId: string, importId: string, choices: unknown): Promise<Outcome> {
  const parsed = columnChoices.safeParse(choices);
  if (!parsed.success) return { ok: false, message: "Pick a match from the menu for each column." };
  const record = await db.query.imports.findFirst({
    where: and(eq(imports.id, importId), eq(imports.userId, userId), eq(imports.status, "matching")),
  });
  if (!record) return { ok: false, message: "The columns of this file have already been checked." };

  const used = Object.entries(parsed.data).filter((entry): entry is [string, Field] => entry[1] !== null);
  const fields = used.map(([, field]) => field);
  const stranger = Object.keys(parsed.data).find((heading) => !record.headings.includes(heading));
  if (stranger !== undefined) return { ok: false, message: `"${stranger}" is not in this file. Please reload the page.` };
  const repeated = used.filter(([, field]) => fields.indexOf(field) !== fields.lastIndexOf(field)).map(([heading]) => heading);
  if (repeated.length > 0) return { ok: false, message: `These columns have the same match: ${repeated.join(", ")}.` };
  const missing = REQUIRED_FIELDS.filter((field) => !fields.includes(field)).map((field) => FIELD_NAMES[field as keyof typeof FIELD_NAMES]);
  if (missing.length > 0) return { ok: false, message: `Still missing: ${missing.join(", ")}. Pick a column for each.` };

  const matches = Object.fromEntries(used);
  const rows = await db.query.sourceRows.findMany({ where: eq(sourceRows.importId, record.id), orderBy: asc(sourceRows.rowNumber) });
  await db.update(imports).set({ matches, stats: scoreAlone({ ...record, matches }, rows), status: "preview" })
    .where(and(eq(imports.id, importId), eq(imports.userId, userId), eq(imports.status, "matching")));
  return { ok: true };
}

export const listImports = (db: Db, userId: string) =>
  db.query.imports.findMany({ where: eq(imports.userId, userId), orderBy: desc(imports.createdAt) });

/** One import on its own, scored only on its own rows, and what it does to the list. */
export async function loadImport(db: Db, userId: string, importId: string) {
  const record = await db.query.imports.findFirst({
    where: and(eq(imports.id, importId), eq(imports.userId, userId), ne(imports.status, "matching")),
  });
  if (!record) return null;

  // An accepted file is compared with the list as it was just before it joined.
  const accepted = await findAccepted(db, userId);
  const place = accepted.findIndex((item) => item.id === importId);
  const earlier = place === -1 ? accepted : accepted.slice(0, place);
  const inputs = await loadRows(db, [...earlier, record]);
  const own = inputs.slice(-1);
  const ownRows = new Set(own[0].rows.map((row) => row.id));
  // Decisions about this file's rows came after it, so they are not part of what the file itself did.
  const people = (await loadDecisions(db, userId)).filter((decision) => !decision.rowIds.some((id) => ownRows.has(id)));

  const result = buildHouses(own, []);
  const before = buildHouses(inputs.slice(0, -1), people);
  const after = buildHouses(inputs, people);
  return {
    record, ...result,
    trends: sourceTrends(record.stats ?? result.stats, earlier.flatMap((item) => item.stats ?? [])),
    effect: describeEffect(before.houses, after.houses),
  };
}

export type ColumnCheck = { heading: string; samples: string[]; match: Field | null; suggestion: Field | null };

/** The headings of a file that is waiting for a person to check them. */
export async function loadColumnCheck(db: Db, userId: string, importId: string) {
  const record = await db.query.imports.findFirst({
    where: and(eq(imports.id, importId), eq(imports.userId, userId), eq(imports.status, "matching")),
  });
  if (!record) return null;
  const rows = await db.query.sourceRows.findMany({
    where: eq(sourceRows.importId, importId), orderBy: asc(sourceRows.rowNumber), limit: 50,
  });
  // Maps, because a heading like "constructor" would find something on any plain object.
  const matches = new Map(Object.entries(record.matches));
  const suggestions = new Map(Object.entries(record.suggestions));
  const columns: ColumnCheck[] = record.headings.map((heading) => ({
    heading,
    samples: sampleValues(rows.map((row) => row.raw), heading),
    match: matches.get(heading) ?? null,
    suggestion: suggestions.get(heading) ?? null,
  }));
  return { record, columns };
}

const sampleValues = (rows: RawRow[], heading: string) =>
  [...new Set(rows.slice(0, 50).map((row) => row[heading]?.trim()).filter(Boolean))].slice(0, 3);

export type HouseRow = { id: string; importId: string; rowNumber: number; fileName: string; raw: RawRow };

/** One house with every original row behind it and everything people decided about it, oldest first. */
export async function loadHouse(db: Db, userId: string, houseKey: string) {
  const { houses, origins, people } = await loadWorkspace(db, userId);
  const house = houses.find((candidate) => candidate.key === houseKey);
  if (!house) return null;
  const rows: HouseRow[] = house.rowIds.map((id) => origins.get(id)!);
  // Correcting a city changes the key, so decisions are also found through the rows they were about.
  const decided = people.filter(({ houseKey: key, rowIds }) => key === houseKey || rowIds.some((id) => house.rowIds.includes(id)));
  return { house, rows, decisions: decided };
}

export async function acceptImport(db: Db, userId: string, importId: string) {
  await db.update(imports).set({ status: "accepted", acceptedAt: sql`now()` })
    .where(and(eq(imports.id, importId), eq(imports.userId, userId), eq(imports.status, "preview")));
}

/** Removes a file the person looked at and did not accept. */
export async function cancelImport(db: Db, userId: string, importId: string) {
  await db.delete(imports)
    .where(and(eq(imports.id, importId), eq(imports.userId, userId), inArray(imports.status, ["matching", "preview"])));
}

/** Takes an accepted file back out. Its record stays, and the list is rebuilt without its rows. */
export async function undoImport(db: Db, userId: string, importId: string) {
  await db.update(imports).set({ status: "undone" })
    .where(and(eq(imports.id, importId), eq(imports.userId, userId), eq(imports.status, "accepted")));
}

/** Removes files that demo visitors left for 30 days without accepting. Supabase marks demo users as anonymous. */
export async function removeOldDrafts(db: Db) {
  await db.delete(imports).where(and(
    inArray(imports.status, ["matching", "preview"]),
    lt(imports.createdAt, sql`now() - interval '30 days'`),
    sql`${imports.userId} in (select id from auth.users where is_anonymous)`,
  ));
}

/** Accepted files in the order they joined. The rules depend on this order, so ties are settled too. */
const findAccepted = (db: Db, userId: string) =>
  db.query.imports.findMany({
    where: and(eq(imports.userId, userId), eq(imports.status, "accepted")),
    orderBy: [asc(imports.acceptedAt), asc(imports.createdAt), asc(imports.id)],
  });

async function loadDecisions(db: Db, userId: string): Promise<Decision[]> {
  const saved = await db.query.decisions.findMany({ where: eq(decisions.userId, userId), orderBy: asc(decisions.createdAt) });
  return saved.map(({ createdAt, ...decision }) => ({ ...decision, at: createdAt.toISOString() }));
}

/** Rebuilds the clean list from accepted files and every saved decision. */
export async function loadWorkspace(db: Db, userId: string) {
  const accepted = await findAccepted(db, userId);
  const inputs = await loadRows(db, accepted);
  const people = await loadDecisions(db, userId);
  const origins = new Map<string, HouseRow>(
    inputs.flatMap(({ id: importId, fileName, rows }) =>
      rows.map(({ id, rowNumber, raw }) => [id, { id, importId, rowNumber, fileName, raw }] as const)),
  );
  return { ...buildHouses(inputs, people), imports: accepted, origins, people };
}

export type NewDecision =
  | { houseKey: string; rowIds: string[]; action: "reject" | "restore" }
  | { houseKey: string; rowIds: string[]; action: "approve" | "edit"; field: Exclude<Decision["field"], "house">; value: string };

export async function saveDecision(db: Db, user: User, input: NewDecision): Promise<Outcome> {
  return db.transaction(async (tx) => {
    await lock(tx, user.id);
    const { houses } = await loadWorkspace(tx, user.id);
    const house = houses.find((candidate) => candidate.key === input.houseKey);
    // The person must be deciding on the rows that are there now, not on an older screen.
    if (!house || !sameRows(house.rowIds, input.rowIds)) return { ok: false, message: "This house has changed. Please look at it again." };

    let field: Decision["field"] = "house";
    let value: string | null = null;
    if ("field" in input) {
      const answer = checkAnswer(house, input);
      if (!answer.ok) return answer;
      ({ field, value } = { field: input.field, value: answer.value });
    }
    const action = input.action === "restore" ? "approve" : input.action;

    // A double click sends the same answer twice. Keep one.
    const last = await tx.query.decisions.findFirst({
      where: and(eq(decisions.userId, user.id), eq(decisions.houseKey, house.key), eq(decisions.field, field)),
      orderBy: desc(decisions.createdAt),
    });
    if (last?.action === action && last.value === value && sameRows(last.rowIds, house.rowIds)) return { ok: true };

    await tx.insert(decisions).values({ userId: user.id, houseKey: house.key, field, action, value, rowIds: house.rowIds, by: user.name });
    return { ok: true };
  });
}

const sameRows = (a: string[], b: string[]) => a.length === b.length && a.every((id) => b.includes(id));

type SavedRow = { id: string; rowNumber: number; raw: RawRow };

/** One file in the shape the rules need. The original row travels along for the house page. */
const toInput = (file: { id: string; fileName: string; matches: ColumnMatches }, rows: SavedRow[]) => ({
  id: file.id,
  fileName: file.fileName,
  rows: rows.map(({ id, rowNumber, raw }) => ({ id, rowNumber, raw, values: applyMatches(raw, file.matches), broken: isBroken(raw) })),
});

const scoreAlone = (file: Parameters<typeof toInput>[0], rows: SavedRow[]) => buildHouses([toInput(file, rows)], []).stats;

async function loadRows(db: Db, records: ImportRecord[]) {
  if (records.length === 0) return [];
  const rows = await db.query.sourceRows.findMany({
    where: inArray(sourceRows.importId, records.map((record) => record.id)), orderBy: asc(sourceRows.rowNumber),
  });
  const byImport = Map.groupBy(rows, (row) => row.importId);
  return records.map((record) => toInput(record, byImport.get(record.id) ?? []));
}
