import { getDb } from "@/db";
import { exportChanges, exportHouses } from "@/lib/rules/export-csv";
import { getUser } from "@/lib/server/session";
import { loadWorkspace } from "@/lib/server/workspace";

export async function GET(_request: Request, { params }: RouteContext<"/export/[kind]">) {
  const { kind } = await params;
  if (kind !== "houses" && kind !== "changes") return new Response("Not found", { status: 404 });
  const user = await getUser();
  if (!user) return new Response("Please start the demo first.", { status: 401 });

  const { houses, origins } = await loadWorkspace(getDb(), user.id);
  const csv = kind === "houses" ? exportHouses(houses) : exportChanges(houses, origins);
  const name = kind === "houses" ? "clean-houses.csv" : "change-log.csv";
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
    },
  });
}
