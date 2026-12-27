import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { decisions } from "@/db/schema";

/** Every decision about one house, oldest first. The rules only report the one that counts now. */
export const loadDecisions = (userId: string, houseKey: string) =>
  getDb().query.decisions.findMany({
    where: and(eq(decisions.userId, userId), eq(decisions.houseKey, houseKey)), orderBy: asc(decisions.createdAt),
  });

export type SavedDecision = Awaited<ReturnType<typeof loadDecisions>>[number];
