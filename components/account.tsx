"use client";

import { createBrowserClient } from "@supabase/ssr";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/env";

export function Account({ name, isDemo }: { name: string; isDemo: boolean }) {
  const router = useRouter();
  const [message, setMessage] = useState("");

  async function signOut() {
    const { error } = await createBrowserClient(SUPABASE_URL, SUPABASE_KEY).auth.signOut({ scope: "local" });
    if (error) return setMessage("Signing out did not work. Please try again.");
    router.push("/");
    router.refresh();
  }

  return (
    <>
      <button popoverTarget="account" className="flex size-11 cursor-pointer items-center justify-center rounded-md hover:bg-ground sm:w-auto sm:px-3">
        <span aria-hidden className="flex size-8 items-center justify-center rounded-full bg-ink text-sm font-bold text-white sm:hidden">{name.charAt(0).toUpperCase()}</span>
        <span className="sr-only sm:not-sr-only sm:max-w-40 sm:truncate sm:font-medium">{name}</span>
        <span className="sr-only">, account</span>
      </button>
      <div id="account" popover="auto"
        className="fixed top-15 right-[max(1rem,calc(50vw-35rem))] left-auto m-0 w-72 rounded-lg border border-line bg-white p-4 text-ink shadow-[0_8px_24px_-8px_rgb(19_33_26/0.25)]">
        <p className="font-semibold break-words">{name}</p>
        <p className="mt-1 mb-4 text-sm text-muted">
          {isDemo ? "This demo lives only in this browser. If you sign out, you cannot open it again." : "Shared login. Others who use it see the same files."}
        </p>
        <button onClick={signOut} className="button-plain w-full">Sign out</button>
        <p role="alert" className="error mt-2">{message}</p>
      </div>
    </>
  );
}
