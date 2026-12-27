import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import Papa from "papaparse";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeEach, expect, test } from "vitest";
import * as schema from "@/db/schema";
import { exportChanges, exportHouses } from "@/lib/rules/export-csv";
import { acceptImport, cancelImport, listImports, loadImport, loadWorkspace, saveDecision, saveImport, type Db } from "@/lib/server/workspace";

const sample = readFileSync("public/samples/messy-properties.csv", "utf8");
const maria = { id: "11111111-1111-4111-8111-111111111111", name: "Maria", isDemo: true };
const omar = { id: "22222222-2222-4222-8222-222222222222", name: "Omar", isDemo: true };
let db: Db;

beforeEach(async () => {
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
