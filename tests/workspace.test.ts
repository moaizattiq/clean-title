import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { eq, sql } from "drizzle-orm";
import Papa from "papaparse";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { GET as keepAwake } from "@/app/api/keep-awake/route";
import * as schema from "@/db/schema";
import { exportChanges, exportHouses } from "@/lib/rules/export-csv";
import { confirmColumnsAction, undoImportAction, uploadAction } from "@/lib/server/actions";
import {
  acceptImport, cancelImport, confirmColumns, listImports, loadColumnCheck, loadHouse, loadImport, loadWorkspace, plainText,
  saveDecision, saveImport, undoImport, type Db,
} from "@/lib/server/workspace";

const sample = readFileSync("public/samples/messy-properties.csv", "utf8");
const maria = { id: "11111111-1111-4111-8111-111111111111", name: "Maria", isDemo: true };
const omar = { id: "22222222-2222-4222-8222-222222222222", name: "Omar", isDemo: true };
let db: Db;

// The actions run for real. Only the sign-in, the database connection and the page change are stand-ins.
vi.mock("@/db", () => ({ getDb: () => db }));
vi.mock("@/lib/server/session", () => ({ requireUser: async () => maria }));
vi.mock("next/navigation", () => ({ redirect: (to: string) => { throw new Error(`Go to ${to}`); } }));

afterEach(() => { vi.unstubAllEnvs(); });
beforeEach(async () => {
  vi.stubEnv("OPENROUTER_API_KEY", "");
  vi.stubEnv("GEMINI_API_KEY", "");
  const local = drizzle(new PGlite(), { schema });
  await migrate(local, { migrationsFolder: "db/migrations" });
  db = local;
});

async function importSample(user = maria) {
  const saved = await saveImport(db, user, "messy-properties.csv", sample);
  if (!saved.ok) throw new Error(saved.message);
  await acceptImport(db, user.id, saved.id);
  return saved.id;
}
const readCsv = (text: string) => Papa.parse<Record<string, string>>(text.trim(), { header: true }).data;

test("a preview does not touch the clean list until it is accepted", async () => {
  const saved = await saveImport(db, maria, "messy-properties.csv", sample);
  if (!saved.ok) throw new Error(saved.message);
  expect((await loadImport(db, maria.id, saved.id))!.stats).toMatchObject({ houses: 120, ready: 105 });
  expect((await loadWorkspace(db, maria.id)).houses).toHaveLength(0);
  await acceptImport(db, maria.id, saved.id);
  expect((await loadWorkspace(db, maria.id)).houses).toHaveLength(120);
});

test("a cancelled preview is gone and can be imported again", async () => {
  const saved = await saveImport(db, maria, "messy-properties.csv", sample);
  if (!saved.ok) throw new Error(saved.message);
  await cancelImport(db, maria.id, saved.id);
  expect(await listImports(db, maria.id)).toHaveLength(0);
  await importSample();
});

test("the same file twice is stopped", async () => {
  await importSample();
  expect(await saveImport(db, maria, "copy.csv", sample)).toMatchObject({ ok: false });
});

test("a decision is saved, and shows in both exports", async () => {
  await importSample();
  const before = await loadWorkspace(db, maria.id);
  const ash = before.houses.find((house) => house.address === "4347 Ash Ave")!;
  expect(readCsv(exportHouses(before.houses))).toHaveLength(105);
  expect(await saveDecision(db, maria, {
    houseKey: ash.key, rowIds: ash.rowIds, action: "approve", field: "list_price", value: "341000",
  })).toEqual({ ok: true });

  const after = await loadWorkspace(db, maria.id);
  const list = readCsv(exportHouses(after.houses));
  expect(list).toHaveLength(106);
  expect(list.find((row) => row.address === "4347 Ash Ave")!.list_price).toBe("341000");
  const log = readCsv(exportChanges(after.houses, after.origins));
  expect(log).toContainEqual(expect.objectContaining({ address: "4347 Ash Ave", field: "Price", to: "341000", changed_by: "Maria" }));
});

test("an answer about an old screen or a bad value is refused", async () => {
  await importSample();
  const { houses } = await loadWorkspace(db, maria.id);
  const waiting = houses.find((house) => house.questions[0]?.field === "sqft")!;
  const answer = { houseKey: waiting.key, rowIds: waiting.rowIds, action: "edit", field: "sqft" } as const;
  expect(await saveDecision(db, maria, { ...answer, value: "big" })).toMatchObject({ ok: false });
  expect(await saveDecision(db, maria, { ...answer, value: "1500", rowIds: [] })).toMatchObject({ ok: false });
  expect(await saveDecision(db, maria, { ...answer, value: "1500" })).toEqual({ ok: true });
});

test("one workspace cannot see or change another", async () => {
  const id = await importSample();
  const [house] = (await loadWorkspace(db, maria.id)).houses;
  expect(await loadImport(db, omar.id, id)).toBeNull();
  expect((await loadWorkspace(db, omar.id)).houses).toHaveLength(0);
  expect(await saveDecision(db, omar, { houseKey: house.key, rowIds: house.rowIds, action: "reject" })).toMatchObject({ ok: false });
  const preview = await saveImport(db, maria, "one.csv", "address,city,state,list_price,sqft\n1 A St,Dallas,TX,200000,1500");
  if (!preview.ok) throw new Error(preview.message);
  await acceptImport(db, omar.id, preview.id);
  await cancelImport(db, omar.id, preview.id);
  expect((await listImports(db, maria.id))[0].status).toBe("preview");
});

test("cells that look like formulas are made harmless", async () => {
  const saved = await saveImport(db, maria, "f.csv", 'address,city,state,list_price,sqft,property_type\n1 A St,Dallas,TX,200000,1500,=1+1');
  if (!saved.ok) throw new Error(saved.message);
  await acceptImport(db, maria.id, saved.id);
  const [row] = readCsv(exportHouses((await loadWorkspace(db, maria.id)).houses));
  expect(row.property_type).toBe("'=1+1");
});

// ---------- Uploads and the column check ----------

const HEAD = "address,city,state,list_price,sqft";
const small = (...rows: string[]) => [HEAD, ...rows].join("\n");
const renamed = "address,city,state,Asking,Living Area,Agent\n1 A St,Dallas,TX,200000,1500,Kim\n2 A St,Dallas,TX,300000,1800,Lee";

async function save(text: string, user = maria, name = "file.csv") {
  const saved = await saveImport(db, user, name, text);
  if (!saved.ok) throw new Error(saved.message);
  return saved.id;
}
async function accept(text: string, user = maria) {
  const id = await save(text, user);
  await acceptImport(db, user.id, id);
  return id;
}
const upload = (content: BlobPart, name = "file.csv") => {
  const form = new FormData();
  form.set("file", new File([content], name));
  return uploadAction(null, form);
};

test("an upload goes to the result, or to the column check when a heading is new", async () => {
  await expect(upload(small("1 A St,Dallas,TX,200000,1500"))).rejects.toThrow(/^Go to \/imports\/[0-9a-f-]+$/);
  await expect(upload(renamed)).rejects.toThrow(/^Go to \/imports\/[0-9a-f-]+\/columns$/);
  expect((await listImports(db, maria.id)).map((item) => item.status)).toEqual(["matching", "preview"]);
});

test("an upload that cannot be read gets a clear message", async () => {
  expect(await uploadAction(null, new FormData())).toEqual({ message: "Choose a CSV file first." });
  expect(await upload("", "empty.csv")).toEqual({ message: "This file is empty." });
  expect(await upload("a", "photo.png")).toEqual({ message: "Only CSV files work here. This one is called \"photo.png\"." });
  expect(await upload("a".repeat(1_000_001))).toEqual({ message: "This file is over the 1 MB limit." });
  expect(await upload(HEAD)).toEqual({ message: "This file has headings but no rows." });
  // Excel's "Unicode Text" has a zero byte beside every letter, and Postgres refuses those.
  expect(await upload(Buffer.from(small("1 A St,Dallas,TX,200000,1500"), "utf16le"))).toMatchObject({ message: expect.stringContaining("CSV UTF-8") });
  expect(await listImports(db, maria.id)).toHaveLength(0);
});

test("letters with accents survive an older Excel file", async () => {
  await expect(upload(Buffer.from(small("1 Peña St,Dallas,TX,200000,1500"), "latin1"))).rejects.toThrow("Go to");
  const [row] = await db.query.sourceRows.findMany();
  expect(row.raw.address).toBe("1 Peña St");
});

test("a file in the column check has no score and cannot be opened or accepted", async () => {
  const id = await save(renamed);
  expect((await listImports(db, maria.id))[0]).toMatchObject({ status: "matching", stats: null });
  expect(await loadImport(db, maria.id, id)).toBeNull();
  await acceptImport(db, maria.id, id);
  expect((await loadWorkspace(db, maria.id)).houses).toHaveLength(0);
  expect((await loadColumnCheck(db, maria.id, id))!.columns).toContainEqual(
    { heading: "Asking", samples: ["200000", "300000"], match: null, suggestion: null },
  );
  expect(await save(renamed)).toBe(id);
  await cancelImport(db, maria.id, id);
  expect(await listImports(db, maria.id)).toHaveLength(0);
});

test("confirmed columns are saved and the file is scored", async () => {
  const id = await save(renamed);
  const matches = { address: "address", city: "city", state: "state", Asking: "list_price", "Living Area": "sqft", Agent: null } as const;
  await expect(confirmColumnsAction(id, matches)).rejects.toThrow(`Go to /imports/${id}`);
  const result = (await loadImport(db, maria.id, id))!;
  expect(result.record).toMatchObject({ status: "preview", stats: { houses: 2, ready: 2 } });
  expect(result.houses[0].values).toMatchObject({ list_price: 200000, sqft: 1500 });
  expect(await confirmColumns(db, maria.id, id, matches)).toMatchObject({ ok: false });
});

test("wrong column matches are refused", async () => {
  const id = await save(renamed);
  const good = { address: "address", city: "city", state: "state", Asking: "list_price", "Living Area": "sqft" };
  const message = async (matches: unknown, user = maria) => {
    const result = await confirmColumns(db, user.id, id, matches);
    return result.ok ? "ok" : result.message;
  };
  expect(await message({ ...good, Asking: null, "Living Area": null })).toBe("Still missing: Price, Size. Pick a column for each.");
  expect(await message({ ...good, Agent: "sqft" })).toBe("These columns have the same match: Living Area, Agent.");
  expect(await message({ ...good, Invented: "beds" })).toContain("not in this file");
  expect(await message({ ...good, toString: "beds" })).toContain("not in this file");
  expect(await message({ ...good, Agent: "password" })).toContain("menu");
  expect(await message(null)).toContain("menu");
  expect(await message(good, omar)).toContain("already been checked");
  expect((await listImports(db, maria.id))[0].status).toBe("matching");
});

test("a heading that is also a JavaScript word does not break the column check", async () => {
  const id = await save(renamed.replace("Agent", "constructor"));
  expect((await loadColumnCheck(db, maria.id, id))!.columns.at(-1)).toMatchObject({ heading: "constructor", match: null, suggestion: null });
});

// ---------- Undo, trends and effect ----------

test("undo takes a file out of the list, keeps its record, and lets it come back", async () => {
  const first = await accept(small("1 A St,Dallas,TX,5,1500"));
  const second = await accept(small("2 A St,Dallas,TX,200000,1500"));
  const [house] = (await loadWorkspace(db, maria.id)).houses;
  await saveDecision(db, maria, { houseKey: house.key, rowIds: house.rowIds, action: "edit", field: "list_price", value: "150000" });
  expect((await loadWorkspace(db, maria.id)).houses[0].values.list_price).toBe(150000);

  await undoImport(db, omar.id, first);
  expect((await loadWorkspace(db, maria.id)).houses).toHaveLength(2);
  await expect(undoImportAction(first)).rejects.toThrow("Go to /imports");
  expect((await loadWorkspace(db, maria.id)).houses.map((item) => item.address)).toEqual(["2 A St"]);
  expect((await listImports(db, maria.id)).map((item) => [item.id, item.status])).toEqual([[second, "accepted"], [first, "undone"]]);

  // An undone file cannot be accepted again by an old screen. Uploading it starts fresh, without the old decision.
  await acceptImport(db, maria.id, first);
  expect((await loadWorkspace(db, maria.id)).houses).toHaveLength(1);
  const again = await accept(small("1 A St,Dallas,TX,5,1500"));
  expect(again).not.toBe(first);
  expect((await loadWorkspace(db, maria.id)).houses.find((item) => item.address === "1 A St")!.status).toBe("waiting");
});

test("a preview can be cancelled but not undone, and an accepted file the other way round", async () => {
  const id = await save(small("1 A St,Dallas,TX,200000,1500"));
  await undoImport(db, maria.id, id);
  expect((await listImports(db, maria.id))[0].status).toBe("preview");
  await acceptImport(db, maria.id, id);
  await cancelImport(db, maria.id, id);
  expect((await listImports(db, maria.id))[0].status).toBe("accepted");
});

test("an import shows what it changes and how its sources did before", async () => {
  const rows = (text: string) => text.replace(HEAD, `${HEAD},source`);
  const first = await accept(rows(small("1 A St,Dallas,TX,5,1500,Agent", "2 A St,Dallas,TX,200000,1500,Agent")));
  const second = await save(rows(small("2 A St,Dallas,TX,200000,1500,Agent", "3 A St,Dallas,TX,200000,1500,County")));
  const check = async () => {
    const { trends, effect } = (await loadImport(db, maria.id, second))!;
    expect(effect).toMatchObject({ newHouses: 1, updatedHouses: 0 }); // The same values again change nothing.
    expect(trends).toEqual([
      { source: "Agent", rows: 1, problemRows: 1, previous: { rows: 2, problemRows: 2 } },
      { source: "County", rows: 1, problemRows: 1, previous: null },
    ]);
  };
  await check();
  await acceptImport(db, maria.id, second);
  await accept(rows(small("9 A St,Dallas,TX,200000,1500,Agent")));
  await check(); // Later files do not change what this one did.
  expect((await loadImport(db, maria.id, first))!.effect).toMatchObject({ newHouses: 2, updatedHouses: 0 });
});

test("a decision made after a file was accepted does not hide the question that file raised", async () => {
  await accept(small("1 A St,Dallas,TX,200000,1500"));
  const second = await accept(small("1 A St,Dallas,TX,900000,1500"));
  expect((await loadImport(db, maria.id, second))!.effect.newQuestions).toBe(1);
  const [house] = (await loadWorkspace(db, maria.id)).houses;
  expect(await saveDecision(db, maria, { houseKey: house.key, rowIds: house.rowIds, action: "approve", field: "list_price", value: "900000" })).toEqual({ ok: true });
  expect((await loadImport(db, maria.id, second))!.effect.newQuestions).toBe(1);
});

// ---------- Double clicks, isolation and names ----------

test("a double click does not save anything twice", async () => {
  const ids = await Promise.all([save(sample), save(sample)]);
  expect(ids[0]).toBe(ids[1]);
  expect(await listImports(db, maria.id)).toHaveLength(1);

  await Promise.all([acceptImport(db, maria.id, ids[0]), acceptImport(db, maria.id, ids[0])]);
  const { houses } = await loadWorkspace(db, maria.id);
  const waiting = houses.find((house) => house.questions[0]?.field === "sqft")!;
  const answer = { houseKey: waiting.key, rowIds: waiting.rowIds, action: "edit", field: "sqft", value: "1500" } as const;
  await Promise.all([saveDecision(db, maria, answer), saveDecision(db, maria, answer)]);
  expect(await db.query.decisions.findMany()).toHaveLength(1);
  await saveDecision(db, maria, { ...answer, value: "1600" });
  await saveDecision(db, maria, answer);
  expect(await db.query.decisions.findMany()).toHaveLength(3);
});

test("a house shows its original rows, only to its owner", async () => {
  await importSample();
  const { houses } = await loadWorkspace(db, maria.id);
  const ash = houses.find((house) => house.address === "4347 Ash Ave")!;
  const { rows } = (await loadHouse(db, maria.id, ash.key))!;
  expect(rows).toHaveLength(ash.rowIds.length);
  expect(rows[0]).toMatchObject({ fileName: "messy-properties.csv", raw: { city: expect.any(String), record_id: expect.any(String) } });
  expect(await loadHouse(db, omar.id, ash.key)).toBeNull();
  expect(await loadColumnCheck(db, omar.id, await save(renamed))).toBeNull();
});

test("a strange name cannot break saving or the exports", async () => {
  const name = plainText('=HYPERLINK("http://x.test"),\u0000\r\n"a', 40);
  expect(name).toBe('=HYPERLINK("http://x.test"),   "a');
  const user = { ...maria, name };
  const id = await save(small("1 A St,Dallas,TX,5,1500"), user, '=1+1,".csv');
  await acceptImport(db, user.id, id);
  const [house] = (await loadWorkspace(db, user.id)).houses;
  await saveDecision(db, user, { houseKey: house.key, rowIds: house.rowIds, action: "edit", field: "list_price", value: "150,000" });
  const after = await loadWorkspace(db, user.id);
  const [change] = readCsv(exportChanges(after.houses, after.origins)).filter((row) => row.field === "Price");
  expect(change).toMatchObject({ to: "150000", changed_by: `'${name}` });
});

// ---------- Daily job ----------

test("the daily job needs its password, and only removes old demo files nobody accepted", async () => {
  await db.execute(sql`create schema auth`);
  await db.execute(sql`create table auth.users (id uuid, is_anonymous boolean)`);
  await db.execute(sql`insert into auth.users values (${maria.id}, true), (${omar.id}, false)`);
  const old = new Date(Date.now() - 31 * 86_400_000);
  const row = (price: number) => small(`1 A St,Dallas,TX,${price},1500`);
  const age = (id: string) => db.update(schema.imports).set({ createdAt: old }).where(eq(schema.imports.id, id));
  const accepted = await accept(row(200000));
  const undone = await accept(row(200001));
  await undoImport(db, maria.id, undone);
  const shared = await save(row(200002), omar);
  for (const id of [accepted, undone, shared, await save(row(200003)), await save(renamed)]) await age(id);
  const recent = await save(row(200004));

  const call = (password?: string) =>
    keepAwake(new Request("http://localhost/api/keep-awake", { headers: password ? { authorization: `Bearer ${password}` } : {} }));
  vi.stubEnv("CRON_SECRET", undefined);
  expect((await call()).status).toBe(401);
  expect((await call("undefined")).status).toBe(401);
  vi.stubEnv("CRON_SECRET", "right");
  expect((await call("wrong")).status).toBe(401);
  expect(await db.query.imports.findMany()).toHaveLength(6);
  expect((await call("right")).status).toBe(200);
  expect((await db.query.imports.findMany()).map((item) => item.id).sort()).toEqual([accepted, undone, shared, recent].sort());
});

test("a broken row is listed, and the rest of the file still loads", async () => {
  const saved = await saveImport(db, maria, "b.csv", "address,city,state,list_price,sqft\n1 A St,Dallas,TX,$144,000,1500\n2 A St,Dallas,TX,150000,1500");
  if (!saved.ok) throw new Error(saved.message);
  const { houses, rejectedRows } = (await loadImport(db, maria.id, saved.id))!;
  expect(houses.map((house) => house.address)).toEqual(["2 A St"]);
  expect(rejectedRows).toEqual([expect.objectContaining({ rowNumber: 1 })]);
});

test("the week 2 file works after the sample: one notice, a trend for each source, and undo puts everything back", async () => {
  await importSample();
  const before = await loadWorkspace(db, maria.id);
  const ash = before.houses.find((house) => house.address === "4347 Ash Ave")!;
  await saveDecision(db, maria, { houseKey: ash.key, rowIds: ash.rowIds, action: "approve", field: "list_price", value: "341000" });
  const settled = (await loadWorkspace(db, maria.id)).houses;

  const week2 = await saveImport(db, maria, "week-2.csv", readFileSync("public/samples/week-2.csv", "utf8"));
  if (!week2.ok) throw new Error(week2.message);
  const preview = (await loadImport(db, maria.id, week2.id))!;
  expect(preview.effect).toMatchObject({ newHouses: 3, nowWaiting: 1, answered: 2, newQuestions: 1, notices: [expect.stringContaining("We kept Maria's $341,000")] });
  expect(preview.trends.every((trend) => trend.previous !== null)).toBe(true);
  await acceptImport(db, maria.id, week2.id);
  expect((await loadWorkspace(db, maria.id)).houses).toHaveLength(123);
  await undoImport(db, maria.id, week2.id);
  expect((await loadWorkspace(db, maria.id)).houses).toEqual(settled);
});
