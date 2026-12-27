import { index, integer, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import type { ColumnMatches, RawRow } from "@/lib/rules/read-csv";
import type { Decision, Stats } from "@/lib/rules/types";

// Row-level security is on with no policies, so the browser can never read these tables directly.
// Only our server can, and every query there is filtered by user.

export const imports = pgTable("imports", {
  id: uuid().primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  fileName: text("file_name").notNull(),
  fingerprint: text().notNull(),
  matches: jsonb().$type<ColumnMatches>().notNull(),
  status: text({ enum: ["preview", "accepted", "undone"] }).notNull().default("preview"),
  stats: jsonb().$type<Stats>().notNull(),
  createdBy: text("created_by").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  acceptedAt: timestamp("accepted_at", { withTimezone: true }),
}, (table) => [index("imports_user").on(table.userId, table.createdAt)]).enableRLS();

/** Rows exactly as they arrived. Never changed after an import. */
export const sourceRows = pgTable("source_rows", {
  id: uuid().primaryKey(),
  importId: uuid("import_id").notNull().references(() => imports.id, { onDelete: "cascade" }),
  rowNumber: integer("row_number").notNull(),
  raw: jsonb().$type<RawRow>().notNull(),
}, (table) => [index("source_rows_import").on(table.importId, table.rowNumber)]).enableRLS();

/** What people decided. Only ever added to. */
export const decisions = pgTable("decisions", {
  id: uuid().primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  houseKey: text("house_key").notNull(),
  field: text().$type<Decision["field"]>().notNull(),
  action: text().$type<Decision["action"]>().notNull(),
  value: text(),
  rowIds: jsonb("row_ids").$type<string[]>().notNull(),
  by: text().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index("decisions_user").on(table.userId, table.createdAt)]).enableRLS();

export const aiCalls = pgTable("ai_calls", {
  id: uuid().primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index("ai_calls_created").on(table.createdAt)]).enableRLS();
