import { sql } from "drizzle-orm";
import type { Db } from "@/lib/server/workspace";

/**
 * Makes requests with the same name take turns, so a double click cannot save something twice.
 * Use it first inside a transaction. Postgres lets go when the transaction ends.
 */
export const lock = (tx: Db, name: string) => tx.execute(sql`select pg_advisory_xact_lock(hashtext(${name}))`);
