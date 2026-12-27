/** Shows the tables, their security setting and row counts. Run: npm run db:check */
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");
const sql = postgres(url, { prepare: false, max: 1 });
const tables = await sql`
  select c.relname as table, c.relrowsecurity as row_security,
    (select count(*)::int from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname) as policies
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' order by 1`;
for (const row of tables) {
  const [{ count }] = await sql`select count(*)::int from ${sql(row.table)}`;
  console.log(`${row.table}: ${count} rows, row security ${row.row_security ? "on" : "OFF"}, ${row.policies} policies`);
}
await sql.end();
