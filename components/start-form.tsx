"use client";

import { createBrowserClient } from "@supabase/ssr";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { NAME_COOKIE, SUPABASE_KEY, SUPABASE_URL } from "@/lib/env";

/** Signs in from the browser, because Supabase limits demo sign-ins by the visitor's own address. */
export function StartForm() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("name")).trim();
    if (!name) return setMessage("Type your name first. It goes in the change history.");
    setBusy(true);
    setMessage("");
    const { error } = await createBrowserClient(SUPABASE_URL, SUPABASE_KEY).auth.signInAnonymously();
    if (error) {
      setBusy(false);
      return setMessage("The demo could not start. Please try again in a minute.");
    }
    document.cookie = `${NAME_COOKIE}=${encodeURIComponent(name)}; path=/; max-age=31536000; samesite=lax`;
    router.push("/imports");
  }

  return (
    <form onSubmit={start} className="flex max-w-sm flex-col gap-3">
      <label htmlFor="name" className="font-medium">Your name</label>
      <input id="name" name="name" maxLength={40} autoComplete="given-name" className="field" aria-describedby="start-note" />
      <button disabled={busy} className="button">{busy ? "Starting…" : "Try the demo"}</button>
      <p id="start-note" className="text-sm text-muted">Your work stays in this browser. No account needed.</p>
      <p role="alert" className="text-sm text-danger">{message}</p>
    </form>
  );
}
