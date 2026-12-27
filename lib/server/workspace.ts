import { createHash, randomUUID } from "node:crypto";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "@/db/schema";
import { buildHouses } from "@/lib/rules/build-houses";
import { checkAnswer } from "@/lib/rules/check-decision";
import type { RowOrigin } from "@/lib/rules/export-csv";
import { MAX_BYTES, applyMatches, readCsv } from "@/lib/rules/read-csv";
import type { Decision, House, ImportInput } from "@/lib/rules/types";

// Every function takes the signed-in user's id and uses it in every query.

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
export type User = { id: string; name: string };
type Outcome<T = object> = ({ ok: true } & T) | { ok: false; message: string };
type ImportRecord = typeof schema.imports.$inferSelect;

const { imports, sourceRows, decisions } = schema;

/** Saves a file as a preview. Nothing joins the clean list until a person accepts it. */
export async function saveImport(db: Db, user: User, fileName: string, text: string): Promise<Outcome<{ id: string }>> {
  if (Buffer.byteLength(text) > MAX_BYTES) return { ok: false, message: "This file is over the 1 MB limit." };
  const file = readCsv(text);
  if (!file.ok) return file;

  const fingerprint = createHash("sha256").update(text).digest("hex");
  const twin = await db.query.imports.findFirst({
    where: and(eq(imports.userId, user.id), eq(imports.fingerprint, fingerprint), inArray(imports.status, ["preview", "accepted"])),
    orderBy: desc(imports.createdAt),
  });
  if (twin?.status === "accepted") {
    return { ok: false, message: `This is the same file as "${twin.fileName}", which is already in your list.` };
  }
  if (twin) return { ok: true, id: twin.id };

  const id = randomUUID();
  const rows = file.rows.map((raw, i) => ({ id: randomUUID(), importId: id, rowNumber: i + 1, raw }));
  const input: ImportInput = {
    id, fileName, rows: rows.map((row) => ({ id: row.id, rowNumber: row.rowNumber, values: applyMatches(row.raw, file.matches) })),
  };
  const { stats } = buildHouses([input], []);
  await db.transaction(async (tx) => {
    await tx.insert(imports).values({ id, userId: user.id, fileName, fingerprint, matches: file.matches, stats, createdBy: user.name });
    for (let i = 0; i < rows.length; i += 1000) await tx.insert(sourceRows).values(rows.slice(i, i + 1000));
  });
  return { ok: true, id };
}

export const listImports = (db: Db, userId: string) =>
  db.query.imports.findMany({ where: eq(imports.userId, userId), orderBy: desc(imports.createdAt) });

/** One import on its own, scored only on its own rows. */
export async function loadImport(db: Db, userId: string, importId: string) {
  const record = await db.query.imports.findFirst({ where: and(eq(imports.id, importId), eq(imports.userId, userId)) });
  if (!record) return null;
  const [input] = await loadRows(db, [record]);
  return { record, ...buildHouses([input], []) };
}

export async function acceptImport(db: Db, userId: string, importId: string) {
  await db.update(imports).set({ status: "accepted", acceptedAt: new Date() })
    .where(and(eq(imports.id, importId), eq(imports.userId, userId), eq(imports.status, "preview")));
}

/** Removes a file the person looked at and did not accept. */
export async function cancelImport(db: Db, userId: string, importId: string) {
  await db.delete(imports)
    .where(and(eq(imports.id, importId), eq(imports.userId, userId), eq(imports.status, "preview")));
}

/** Rebuilds the clean list from accepted files and every saved decision. */
export async function loadWorkspace(db: Db, userId: string) {
  const accepted = await db.query.imports.findMany({
    where: and(eq(imports.userId, userId), eq(imports.status, "accepted")), orderBy: asc(imports.acceptedAt),
  });
  const inputs = await loadRows(db, accepted);
  const saved = await db.query.decisions.findMany({ where: eq(decisions.userId, userId), orderBy: asc(decisions.createdAt) });
  const people: Decision[] = saved.map(({ createdAt, ...decision }) => ({ ...decision, at: createdAt.toISOString() }));
  const origins = new Map<string, RowOrigin>(
    inputs.flatMap((file) => file.rows.map((row) => [row.id, { fileName: file.fileName, rowNumber: row.rowNumber }] as const)),
  );
  return { ...buildHouses(inputs, people), imports: accepted, origins };
}

export type NewDecision =
  | { houseKey: string; rowIds: string[]; action: "reject" }
  | { houseKey: string; rowIds: string[]; action: "approve" | "edit"; field: Exclude<Decision["field"], "house">; value: string };

export async function saveDecision(db: Db, user: User, input: NewDecision): Promise<Outcome> {
  const { houses } = await loadWorkspace(db, user.id);
  const house = houses.find((candidate) => candidate.key === input.houseKey);
  // The person must be deciding on the rows that are there now, not on an older screen.
  if (!house || !sameRows(house, input.rowIds)) return { ok: false, message: "This house has changed. Please look at it again." };

  let field: Decision["field"] = "house";
  let value: string | null = null;
  if (input.action !== "reject") {
    const answer = checkAnswer(house, input);
    if (!answer.ok) return answer;
    ({ field, value } = { field: input.field, value: answer.value });
  }
  await db.insert(decisions).values({
    userId: user.id, houseKey: house.key, field, action: input.action, value, rowIds: house.rowIds, by: user.name,
  });
  return { ok: true };
}

const sameRows = (house: House, rowIds: string[]) =>
  house.rowIds.length === rowIds.length && house.rowIds.every((id) => rowIds.includes(id));

async function loadRows(db: Db, records: ImportRecord[]): Promise<ImportInput[]> {
  if (records.length === 0) return [];
  const rows = await db.query.sourceRows.findMany({
    where: inArray(sourceRows.importId, records.map((record) => record.id)), orderBy: asc(sourceRows.rowNumber),
  });
  const byImport = Map.groupBy(rows, (row) => row.importId);
  return records.map((record) => ({
    id: record.id,
    fileName: record.fileName,
    rows: (byImport.get(record.id) ?? []).map((row) => ({
      id: row.id, rowNumber: row.rowNumber, values: applyMatches(row.raw, record.matches),
    })),
  }));
}
