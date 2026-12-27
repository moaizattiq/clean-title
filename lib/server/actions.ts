"use server";

import { readFile } from "node:fs/promises";
import path from "node:path";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db";
import type { Field } from "@/lib/rules/types";
import { requireUser } from "@/lib/server/session";
import { acceptImport, cancelImport, saveDecision, saveImport } from "@/lib/server/workspace";

/** Null means it worked. */
export type FormState = { message: string } | null;

const SAMPLES = { sample: "messy-properties.csv", "week-2": "week-2.csv" };

/** The form sends which=sample or which=week-2. */
export async function importSampleAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const fileName = SAMPLES[z.enum(["sample", "week-2"]).parse(form.get("which") ?? "sample")];
  const text = await readFile(path.join(process.cwd(), "public/samples", fileName), "utf8");
  const saved = await saveImport(getDb(), user, fileName, text);
  if (!saved.ok) return { message: saved.message };
  redirect(`/imports/${saved.id}`);
}

/** The form sends one CSV as "file". Goes to the column check if needed, otherwise to the result. */
export async function uploadAction(_: FormState, form: FormData): Promise<FormState> {
  await requireUser();
  void form;
  return { message: "Uploads are not built yet." };
}

/** Saves the checked headings, then shows the result. Null means "do not use this column". */
export async function confirmColumnsAction(id: string, matches: Record<string, Field | null>): Promise<FormState> {
  await requireUser();
  void [id, matches];
  return { message: "The column check is not built yet." };
}

const importId = z.uuid();

export async function acceptImportAction(id: string) {
  const user = await requireUser();
  await acceptImport(getDb(), user.id, importId.parse(id));
  redirect("/review");
}

export async function cancelImportAction(id: string) {
  const user = await requireUser();
  await cancelImport(getDb(), user.id, importId.parse(id));
  redirect("/imports");
}

/** Takes an accepted file back out of the list. */
export async function undoImportAction(id: string): Promise<FormState> {
  await requireUser();
  importId.parse(id);
  return { message: "Undo is not built yet." };
}

const house = { houseKey: z.string().min(1).max(300), rowIds: z.array(z.uuid()).min(1).max(5000) };
const decision = z.discriminatedUnion("action", [
  z.object({ action: z.enum(["reject", "restore"]), ...house }),
  z.object({
    action: z.enum(["approve", "edit"]), field: z.enum(["list_price", "sqft", "zip", "city"]),
    value: z.string().trim().min(1).max(100), ...house,
  }),
]);

export async function decideAction(input: z.infer<typeof decision>): Promise<FormState> {
  const user = await requireUser();
  const parsed = decision.safeParse(input);
  if (!parsed.success) return { message: "Type a value first." };
  const saved = await saveDecision(getDb(), user, parsed.data);
  if (!saved.ok) return { message: saved.message };
  refresh();
  return null;
}
