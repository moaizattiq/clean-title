import type { House } from "@/lib/rules/types";

export const FILTERS = [
  { id: "all", label: "All", has: () => true },
  { id: "ready", label: "Ready", has: (house: House) => house.status === "ready" },
  { id: "waiting", label: "Waiting", has: (house: House) => house.status === "waiting" },
  { id: "change", label: "Change pending", has: (house: House) => house.status === "ready" && house.questions.length > 0 },
  { id: "rejected", label: "Rejected", has: (house: House) => house.status === "rejected" },
] as const;

const words = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean);

/** Every word typed must start a word in the address, city, state or ZIP. */
export function matchesSearch(house: House, query: string): boolean {
  const own = words(`${house.address} ${house.city} ${house.state} ${house.values.zip ?? ""}`);
  return words(query).every((word) => own.some((candidate) => candidate.startsWith(word)));
}

export function housesHref({ q, show, page = 1 }: { q: string; show: string; page?: number }): string {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (show !== "all") params.set("show", show);
  if (page > 1) params.set("page", String(page));
  return params.size > 0 ? `/houses?${params}` : "/houses";
}
