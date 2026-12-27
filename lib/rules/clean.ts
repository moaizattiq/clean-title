import places from "@/data/us-places.json";

const PLACES = places as Record<string, string[]>;
const realCities = new Map(Object.entries(PLACES).map(([state, names]) => [state, new Set(names)]));

const tidy = (text: string) => text.trim().replace(/\s+/g, " ");
export const isBlank = (text: string) => /^(|-|n\/?a|none|null|unknown|tbd|\?+)$/i.test(text.trim());

/** Looks a word up in one of the tables below. Plain `table[word]` would find built-in names such as "constructor". */
const lookUp = (table: Record<string, string>, word: string) => (Object.hasOwn(table, word) ? table[word] : undefined);

// ---------- Address (rule 1) ----------

const ENDINGS: Record<string, string> = {
  street: "st", avenue: "ave", av: "ave", lane: "ln", drive: "dr", court: "ct", boulevard: "blvd",
  road: "rd", place: "pl", terrace: "ter", parkway: "pkwy", circle: "cir", trail: "trl", highway: "hwy",
};
const DIRECTIONS: Record<string, string> = {
  north: "n", south: "s", east: "e", west: "w",
  northeast: "ne", northwest: "nw", southeast: "se", southwest: "sw",
};
/** "Apt 4", "Apt4", "Apt #4" and "#4", but not the "ste" in "Stephens". */
const UNIT = /(?:\s+(?:apartment|apt|unit|suite|ste)(?:\s*#\s*|\s+|(?=\d))|\s*#\s*)([a-z0-9-]+)$/i;

/** In "100 North St" and "12 Court St" the word before the ending is the street's name, so it stays. */
function shorten(word: string, i: number, words: string[]): string {
  const next = words[i + 1];
  const isName = i === 1 && next !== undefined && (lookUp(ENDINGS, next) || Object.values(ENDINGS).includes(next));
  return isName ? word : (lookUp(ENDINGS, word) ?? lookUp(DIRECTIONS, word) ?? word);
}

function addressWords(raw: string): { words: string[]; unit: string | null } {
  const text = tidy(raw.replace(/[.,|]/g, " "));
  const unit = text.match(UNIT);
  const street = unit ? text.slice(0, unit.index) : text;
  return {
    words: tidy(street).toLowerCase().split(" ").map(shorten),
    unit: unit ? unit[1].toLowerCase() : null,
  };
}

/** The address used to decide if two rows are the same house. */
export function addressKey(raw: string): string {
  const { words, unit } = addressWords(raw);
  const plain = words.map((word) => word.replace(/^(\d+)(st|nd|rd|th)$/, "$1"));
  return plain.join(" ") + (unit ? ` unit ${unit}` : "");
}

/** The address shown to people. */
export function addressLabel(raw: string): string {
  const { words, unit } = addressWords(raw);
  const label = words.map((word) => (/^(ne|nw|se|sw)$/.test(word) ? word.toUpperCase() : capital(word)));
  return label.join(" ") + (unit ? ` Unit ${unit.toUpperCase()}` : "");
}

/** An address needs a house number and a street name. */
export function isUsableAddress(raw: string): boolean {
  const [number, ...street] = addressWords(raw).words;
  return /^\d/.test(number) && street.some((word) => /[a-z0-9]/.test(word));
}

/** Splits "12 Oak St, Dallas, TX 75201". Returns null unless it ends in a city and a state we know. */
export function splitFullAddress(raw: string) {
  const parts = tidy(raw).match(/^(.+),\s*([^,]+),\s*([a-z. ]+?)\s*(\d{5}(?:-\d{4})?)?$/i);
  if (!parts || !cleanState(parts[3])) return null;
  return { address: parts[1], city: parts[2].trim(), state: parts[3], zip: parts[4] ?? "" };
}

const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

// ---------- State and city (rules 2 and 3) ----------

const STATE_NAMES: Record<string, string> = {
  alabama: "AL", alaska: "AK", arizona: "AZ", arkansas: "AR", california: "CA", colorado: "CO",
  connecticut: "CT", delaware: "DE", "district of columbia": "DC", florida: "FL", georgia: "GA",
  hawaii: "HI", idaho: "ID", illinois: "IL", indiana: "IN", iowa: "IA", kansas: "KS", kentucky: "KY",
  louisiana: "LA", maine: "ME", maryland: "MD", massachusetts: "MA", michigan: "MI", minnesota: "MN",
  mississippi: "MS", missouri: "MO", montana: "MT", nebraska: "NE", nevada: "NV", "new hampshire": "NH",
  "new jersey": "NJ", "new mexico": "NM", "new york": "NY", "north carolina": "NC", "north dakota": "ND",
  ohio: "OH", oklahoma: "OK", oregon: "OR", pennsylvania: "PA", "rhode island": "RI",
  "south carolina": "SC", "south dakota": "SD", tennessee: "TN", texas: "TX", utah: "UT", vermont: "VT",
  virginia: "VA", washington: "WA", "west virginia": "WV", wisconsin: "WI", wyoming: "WY",
};
/** Common short forms. Each has only one meaning. */
const STATE_SHORT: Record<string, string> = {
  ala: "AL", ariz: "AZ", ark: "AR", cal: "CA", calif: "CA", colo: "CO", conn: "CT", del: "DE", fla: "FL", ill: "IL",
  ind: "IN", kan: "KS", kans: "KS", mass: "MA", mich: "MI", minn: "MN", miss: "MS", mont: "MT", neb: "NE", nebr: "NE",
  nev: "NV", okla: "OK", ore: "OR", penn: "PA", penna: "PA", tenn: "TN", tex: "TX", wash: "WA", "w va": "WV",
  wis: "WI", wisc: "WI", wyo: "WY",
};
const STATE_CODES = new Set(Object.values(STATE_NAMES));

export function cleanState(raw: string): string | null {
  const text = tidy(raw.replace(/\./g, ""));
  const code = text.toUpperCase();
  return STATE_CODES.has(code) ? code : (lookUp(STATE_NAMES, text.toLowerCase()) ?? lookUp(STATE_SHORT, text.toLowerCase()) ?? null);
}

const CITY_WORDS: Record<string, string> = { ft: "fort", mt: "mount", saint: "st" };

/** Lowercase city with "Ft" written out and no accents, or null when there is nothing usable. */
export function cleanCity(raw: string): string | null {
  if (isBlank(raw) || !/[a-z]/i.test(raw)) return null;
  const text = tidy(raw.normalize("NFKD").replace(/[\u0300-\u036f.'’]/g, "").toLowerCase().replace(/[,|]/g, " "));
  return text.split(" ").map((word) => lookUp(CITY_WORDS, word) ?? word).join(" ");
}

/** "winston-salem" becomes "Winston-Salem", and "mckinney" becomes "McKinney". */
export const cityLabel = (city: string) =>
  city.replace(/[a-z]+/g, (word) => (/^mc[a-z]{2}/.test(word) ? `Mc${capital(word.slice(2))}` : capital(word)));
export const isRealCity = (city: string, state: string) => realCities.get(state)?.has(city) ?? false;

/** True when one added, missing or changed letter turns one word into the other. */
export function isOneLetterOff(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  let i = 0;
  while (i < short.length && short[i] === long[i]) i++;
  const restOfShort = short.length === long.length ? short.slice(i + 1) : short.slice(i);
  return restOfShort === long.slice(i + 1);
}

export type CityFix =
  | { kind: "ok"; city: string }
  | { kind: "fixed"; city: string }
  | { kind: "unclear"; city: string; choices: string[] }
  | { kind: "unknown"; city: string };

/** Rule 3. `known` holds the real cities in this file and in the saved houses, for this state. */
export function fixCity(city: string, state: string, known: Set<string>): CityFix {
  if (isRealCity(city, state)) return { kind: "ok", city };
  const close = [...known].filter((other) => isOneLetterOff(city, other)).sort();
  if (close.length === 1) return { kind: "fixed", city: close[0] };
  if (close.length > 1) return { kind: "unclear", city, choices: close };
  return { kind: "unknown", city };
}

// ---------- ZIP (rules 10 and 11) ----------

/** The first three digits each state's ZIP codes can start with. */
const ZIP_STARTS: Record<string, [number, number][]> = {
  AL: [[350, 369]], AK: [[995, 999]], AZ: [[850, 865]], AR: [[716, 729], [755, 755]], CA: [[900, 961]],
  CO: [[800, 816]], CT: [[60, 69]], DE: [[197, 199]], DC: [[200, 205], [569, 569]], FL: [[320, 349]],
  GA: [[300, 319], [398, 399]], HI: [[967, 968]], ID: [[832, 838]], IL: [[600, 629]], IN: [[460, 479]],
  IA: [[500, 528]], KS: [[660, 679]], KY: [[400, 427]], LA: [[700, 714]], ME: [[39, 49]],
  MD: [[206, 219]], MA: [[10, 27], [55, 55]], MI: [[480, 499]], MN: [[550, 567]], MS: [[386, 397]],
  MO: [[630, 658]], MT: [[590, 599]], NE: [[680, 693]], NV: [[889, 898]], NH: [[30, 38]], NJ: [[70, 89]],
  NM: [[870, 884]], NY: [[5, 5], [63, 63], [100, 149]], NC: [[270, 289]], ND: [[580, 588]],
  OH: [[430, 459]], OK: [[730, 732], [734, 749]], OR: [[970, 979]], PA: [[150, 196]], RI: [[28, 29]],
  SC: [[290, 299]], SD: [[570, 577]], TN: [[370, 385]], TX: [[733, 733], [750, 799], [885, 885]],
  UT: [[840, 847]], VT: [[50, 59]], VA: [[201, 201], [220, 246]], WA: [[980, 994]], WV: [[247, 268]],
  WI: [[530, 549]], WY: [[820, 831], [834, 834]],
};

export type Zip = { kind: "ok" | "wrong_state"; zip: string } | { kind: "missing"; zip: null };

export function cleanZip(raw: string, state: string): Zip {
  const match = tidy(raw).match(/^(\d{5})(?:-?\d{4}|\.0)?$/);
  if (!match) return { kind: "missing", zip: null };
  const start = Number(match[1].slice(0, 3));
  const fits = ZIP_STARTS[state].some(([low, high]) => start >= low && start <= high);
  return { kind: fits ? "ok" : "wrong_state", zip: match[1] };
}

// ---------- Numbers (rules 2 and 7) ----------

/** Reads "$144,000.0", "1,575 sqft" and "$475k". Returns null when it is not clearly one number. */
export function cleanNumber(raw: string): number | null {
  const text = raw.trim().toLowerCase().replace(/^\$\s*/, "").replace(/\s*(sq\.?\s*ft\.?|sq(?:uare|\.)?\s*feet|sf|usd)$/, "");
  const parts = text.match(/^(-?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?)(k?)$/);
  if (!parts) return null;
  return Math.round(Number(parts[1].replace(/,/g, "")) * (parts[2] ? 1000 : 1) * 100) / 100;
}

export const PRICE_RANGE = { low: 10_000, high: 5_000_000 };
export const SIZE_RANGE = { low: 300, high: 20_000 };
export const isBetween = (value: number, range: { low: number; high: number }) =>
  value >= range.low && value <= range.high;

export function cleanText(raw: string): string | null {
  return isBlank(raw) ? null : tidy(raw).toLowerCase().split(" ").map(capital).join(" ");
}

// ---------- Dates (rule 4) ----------

export type DateOrder = "day_first" | "month_first" | "unclear";
const withoutTime = (raw: string) => raw.trim().replace(/[T ]\d{1,2}:.*$/, "");
const YEAR_LAST = /^(\d{1,2})([-/.])(\d{1,2})\2(\d{4})$/;

/** Looks at every date in the file to learn which number comes first for each separator. */
export function learnDateOrders(dates: string[]): Record<string, DateOrder> {
  const seen: Record<string, { day: boolean; month: boolean }> = {};
  for (const raw of dates) {
    const match = withoutTime(raw).match(YEAR_LAST);
    if (!match) continue;
    const [, first, separator, second, year] = match;
    const proof = (seen[separator] ??= { day: false, month: false });
    // Only a real date proves anything, so "99/99/2026" is ignored.
    if (Number(first) > 12 && isoDate(year, second, first)) proof.day = true;
    if (Number(second) > 12 && isoDate(year, first, second)) proof.month = true;
  }
  return Object.fromEntries(
    Object.entries(seen).map(([separator, { day, month }]) => [
      separator,
      day === month ? "unclear" : day ? "day_first" : "month_first",
    ]),
  );
}

/** Returns YYYY-MM-DD, or null when the date is missing, impossible or unclear. */
export function cleanDate(raw: string, orders: Record<string, DateOrder>): string | null {
  const text = withoutTime(raw);
  const yearFirst = text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (yearFirst) return isoDate(yearFirst[1], yearFirst[2], yearFirst[3]);

  const match = text.match(YEAR_LAST);
  if (!match) return null;
  const [, first, separator, second, year] = match;
  // A number over 12 can only be a day, and 05/05 reads the same both ways.
  if (Number(first) > 12 || first.padStart(2, "0") === second.padStart(2, "0")) return isoDate(year, second, first);
  if (Number(second) > 12) return isoDate(year, first, second);
  if (orders[separator] === "day_first") return isoDate(year, second, first);
  if (orders[separator] === "month_first") return isoDate(year, first, second);
  return null;
}

function isoDate(year: string, month: string, day: string): string | null {
  const iso = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  const date = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(iso) ? iso : null;
}
