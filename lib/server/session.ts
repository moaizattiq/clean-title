import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NAME_COOKIE, SUPABASE_KEY, SUPABASE_URL } from "@/lib/env";
import { plainText, type User } from "./workspace";

export async function getSupabase() {
  const store = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (all) => {
        try {
          for (const { name, value, options } of all) store.set(name, value, options);
        } catch {
          // Pages cannot write cookies. proxy.ts refreshes the session instead.
        }
      },
    },
  });
}

/** The signed-in person, or null. The token is verified, not just read. */
export async function getUser(): Promise<User | null> {
  const { data } = await (await getSupabase()).auth.getClaims();
  if (!data) return null;
  const name = plainText((await cookies()).get(NAME_COOKIE)?.value ?? "", 40);
  return { id: data.claims.sub, name: name || "Unnamed reviewer", isDemo: data.claims.is_anonymous === true };
}

export async function requireUser(): Promise<User> {
  return (await getUser()) ?? redirect("/");
}
