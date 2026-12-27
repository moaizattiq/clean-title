import { getDb } from "@/db";
import { aiCalls, decisions, imports } from "@/db/schema";
import { removeOldDrafts } from "@/lib/server/workspace";

/** Vercel calls this once a day. Supabase pauses free projects that nobody uses for a week. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Not allowed", { status: 401 });

  const db = getDb();
  await removeOldDrafts(db);
  for (const table of [imports, decisions, aiCalls]) await db.$count(table);
  return Response.json({ ok: true });
}
