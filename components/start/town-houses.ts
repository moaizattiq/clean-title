/** The 120 houses in the sample file: type (single family, townhouse or duplex), how many rows it had, and "!" if it waits for a person. */
export const TOWN_HOUSES = (
  "S1 S4 S4 T1! S1 D1! T4 T4 S3! S3 S1 S1 S1! D1 D1 S1 D1 D1 S1 D4 T1! S1 D1 S1 T1 S1 S1 T1 T1 D4 S1 S1 D2 S3 T4! " +
  "S1 S4 D1 D1 D1 D1 S1 S1 T1 T1 T1 S1 T1 T1 T1 D1 T1 T4 S3 T3 T1 S1 S4 T1 S2 T1 S1 T1 T1 T1 S1 S1 T1! S1 T1 S1 " +
  "S1 T2 T1 S2 T1 S1 D4 S1! S4 S3 S1 T1 T1! S1 S1 T1 D1! S1 D1 S1! S1! T2 S1! S1 D1 S4 S1! S1 S1 S3 D2 S1 S1 S1 " +
  "D1 S1 S4 S1 S1 S4 S1 S1 S1 S2 S1 S2! S1 S1 S1"
).split(" ").map((code) => ({ type: code[0] as "S" | "T" | "D", rows: Number(code[1]), waiting: code.endsWith("!") }));
