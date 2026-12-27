import { ASK_NAMES } from "@/lib/format";
import type { House, Question } from "@/lib/rules/types";
import { lotStatus } from "./lot";
import type { MapHouse } from "./lot-map";
import { houseType, seedOf } from "./roof";

export function questionTitle({ field, reason }: Question): string {
  const name = ASK_NAMES[field];
  if (reason === "disagree") return `Which ${name} is right?`;
  if (reason === "later_change") return `Should the ${name} change?`;
  if (reason === "above_arv") return `Is this ${name} right?`;
  if (reason === "unclear_city") return "Which city is this house in?";
  return `What is the ${name}?`;
}

/** The same question as a short statement, for lists and the map. */
export function questionNote({ field, reason }: Question): string {
  const name = ASK_NAMES[field];
  switch (reason) {
    case "missing": return `No ${name} in the file`;
    case "not_believable": return `The ${name} is hard to believe`;
    case "disagree": return `The rows disagree on the ${name}`;
    case "above_arv": return `The ${name} is above the value after repairs (ARV)`;
    case "wrong_state": return `The ${name} is from another state`;
    case "unclear_city": return "The city could be more than one";
    case "later_change": return `A later file has a different ${name}`;
  }
}

export const wasDecided = (house: House) => house.changes.some((change) => change.rule === "person");

export const toMapHouse = (house: House): MapHouse => ({
  key: house.key, address: house.address, city: house.city, state: house.state, status: lotStatus(house), type: houseType(house.values.property_type), seed: seedOf(house.key),
  rows: house.rowIds.length, decided: wasDecided(house),
  note: house.status === "rejected" ? "" : house.questions.map(questionNote).join(". "),
});
