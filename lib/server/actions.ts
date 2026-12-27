"use server";

import { readFile } from "node:fs/promises";
import path from "node:path";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db";
import { MAX_BYTES } from "@/lib/rules/read-csv";
import type { Field } from "@/lib/rules/types";
import { requireUser } from "@/lib/server/session";
import {
  acceptImport, cancelImport, confirmColumns, plainText, saveDecision, saveImport, undoImport,
} from "@/lib/server/workspace";

/** Null means it worked. `importId` is the first import when the same file comes twice. */
export type FormState = { message: string; importId?: string } | null;

const SAMPLES = { sample: "messy-properties.csv", "week-2": "week-2.csv" };

/** The form sends which=sample or which=week-2. */
export async function importSampleAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const fileName = SAMPLES[z.enum(["sample", "week-2"]).parse(form.get("which") ?? "sample")];
  const text = await readFile(path.join(process.cwd(), "public/samples", fileName), "utf8");
  return openImport(await saveImport(getDb(), user, fileName, text));
}

/** The form sends one CSV as "file". Goes to the column check if needed, otherwise to the result. */
export async function uploadAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const file = form.get("file");
  if (!(file instanceof File) || !file.name) return { message: "Choose a CSV file first." };
  const fileName = plainText(file.name, 200);
  if (!/\.csv$/i.test(file.name)) return { message: `Only CSV files work here. This one is called "${fileName}".` };
  if (file.size === 0) return { message: "This file is empty." };
  if (file.size > MAX_BYTES) return { message: "This file is over the 1 MB limit." };
  return openImport(await saveImport(getDb(), user, fileName, decode(await file.arrayBuffer())));
}

/** Older versions of Excel save CSV files in Windows-1252 instead of UTF-8. */
function decode(bytes: ArrayBuffer) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

function openImport(saved: Awaited<ReturnType<typeof saveImport>>): FormState {
  if (!saved.ok) return { message: saved.message, importId: saved.importId };
  redirect(saved.status === "matching" ? `/imports/${saved.id}/columns` : `/imports/${saved.id}`);
}

/** Saves the checked headings, then shows the result. Null means "do not use this column". */
export async function confirmColumnsAction(id: string, matches: Record<string, Field | null>): Promise<FormState> {
  const user = await requireUser();
  const saved = await confirmColumns(getDb(), user.id, importId.parse(id), matches);
  if (!saved.ok) return { message: saved.message };
  redirect(`/imports/${id}`);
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
  const user = await requireUser();
  await undoImport(getDb(), user.id, importId.parse(id));
  redirect("/imports");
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
