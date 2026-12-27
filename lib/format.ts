export const formatNumber = (value: number) => value.toLocaleString("en-US");
export const formatPercent = (part: number, whole: number) => (whole === 0 ? "0%" : `${Math.round((part / whole) * 100)}%`);

export function formatValue(field: string, value: string): string {
  if (field === "list_price") return `$${formatNumber(Number(value))}`;
  if (field === "sqft") return `${formatNumber(Number(value))} sq ft`;
  return value;
}
