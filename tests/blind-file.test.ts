import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { buildHouses } from "@/lib/rules/build-houses";
import { applyMatches, isBroken, readCsv } from "@/lib/rules/read-csv";

// Gemini wrote this file and its answer key without seeing our rules. docs/BLIND_TEST.md has the story and the scores.
type Answer = { rows: number[]; expect: "ready" | "person"; values: Record<string, string | number | null> };
const key = JSON.parse(readFileSync("tests/blind/answers.json", "utf8")) as { houses: Answer[] };

test("the hidden-answer file keeps its score, and no wrong value gets through", () => {
  const file = readCsv(readFileSync("tests/blind/blind.csv", "utf8"));
  if (!file.ok) throw new Error(file.message);
  const rows = file.rows.map((raw, i) => ({ id: `${i + 1}`, rowNumber: i + 1, values: applyMatches(raw, file.matches), broken: isBroken(raw) }));
  const { houses } = buildHouses([{ id: "blind", fileName: "blind.csv", rows }], []);
  const byRows = new Map(houses.map((house) => [house.rowIds.map(Number).sort((a, b) => a - b).join(), house]));

  const score = { joined: 0, rightCall: 0, rightValues: 0, blankValues: 0, wrongValues: 0 };
  for (const answer of key.houses) {
    const house = byRows.get([...answer.rows].sort((a, b) => a - b).join());
    if (!house) continue;
    score.joined++;
    if ((house.status === "ready") !== (answer.expect === "ready")) continue;
    score.rightCall++;
    if (house.status !== "ready") continue;
    for (const [field, value] of Object.entries(answer.values)) {
      const ours = house.values[field as keyof typeof house.values];
      if (String(ours) === String(value)) score.rightValues++;
      else if (ours === null) score.blankValues++;
      else score.wrongValues++;
    }
  }
  expect(score).toEqual({ joined: 53, rightCall: 52, rightValues: 189, blankValues: 1, wrongValues: 0 });
});
