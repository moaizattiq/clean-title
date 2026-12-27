"use server";

import { readFile } from "node:fs/promises";
import path from "node:path";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db";
import { requireUser } from "@/lib/server/session";
import { acceptImport, cancelImport, saveDecision, saveImport } from "@/lib/server/workspace";

export type FormState = { message: string } | null;

export async function importSampleAction(): Promise<FormState> {
  const user = await requireUser();
  const text = await readFile(path.join(process.cwd(), "public/samples/messy-properties.csv"), "utf8");
  const saved = await saveImport(getDb(), user, "messy-properties.csv", text);
  if (!saved.ok) return { message: saved.message };
  redirect(`/imports/${saved.id}`);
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

const house = { houseKey: z.string().min(1).max(300), rowIds: z.array(z.uuid()).min(1).max(5000) };
const decision = z.discriminatedUnion("action", [
  z.object({ action: z.literal("reject"), ...house }),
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
