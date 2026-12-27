import { cleanCity, cityLabel, cleanNumber } from "./clean";
import type { House, Question } from "./types";

export type Answer = { field: Question["field"]; value: string };

/** Checks a person's answer. Unusual prices and sizes are allowed, but nonsense is not. */
export function checkAnswer(house: House, { field, value }: Answer): { ok: true; value: string } | { ok: false; message: string } {
  if (field === "city") {
    const city = cleanCity(value);
    const choices = house.questions.find((question) => question.field === "city")?.options.map((option) => option.value) ?? [];
    return city && choices.includes(cityLabel(city))
      ? { ok: true, value: cityLabel(city) }
      : { ok: false, message: "Pick one of the cities shown." };
  }
  if (field === "zip") {
    return /^\d{5}$/.test(value.trim())
      ? { ok: true, value: value.trim() }
      : { ok: false, message: "A ZIP needs exactly 5 digits." };
  }
  const number = cleanNumber(value);
  if (number === null || Math.round(number) <= 0 || number > 1_000_000_000) {
    return { ok: false, message: `Type the ${field === "sqft" ? "size" : "price"} as a number above 0.` };
  }
  return { ok: true, value: String(Math.round(number)) };
}
