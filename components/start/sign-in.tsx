"use client";

import { createBrowserClient } from "@supabase/ssr";
import { useState, type FormEvent } from "react";
import { NAME_COOKIE, SUPABASE_KEY, SUPABASE_URL } from "@/lib/env";

type Auth = ReturnType<typeof createBrowserClient>["auth"];

/** Signs in from the browser, because Supabase limits demo sign-ins by the visitor's own address. */
function useSignIn() {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function signIn(form: HTMLFormElement, enter: (auth: Auth, data: FormData) => Promise<string | null>) {
    const data = new FormData(form);
    const name = String(data.get("name")).trim();
    if (!name) return setMessage("Type your name first. It goes in the history of changes.");
    setBusy(true);
    setMessage("");
    const problem = await enter(createBrowserClient(SUPABASE_URL, SUPABASE_KEY).auth, data);
    if (problem) {
      setBusy(false);
      return setMessage(problem);
    }
    document.cookie = `${NAME_COOKIE}=${encodeURIComponent(name)}; path=/; max-age=31536000; samesite=lax`;
    // A full page load on purpose. After a sign-out the router still holds "/imports goes to /", and would bounce between the two.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/imports");
  }

  return { message, busy, signIn };
}

export function DemoForm() {
  const { message, busy, signIn } = useSignIn();
  const start = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void signIn(event.currentTarget, async (auth) => {
      const { error } = await auth.signInAnonymously();
      return error && "The demo could not start. Please try again in a minute.";
    });
  };
  return (
    <form onSubmit={start} noValidate className="flex flex-col gap-2">
      <label htmlFor="demo-name" className="font-semibold">Your name</label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input id="demo-name" name="name" maxLength={40} autoComplete="given-name" aria-describedby="demo-note demo-error" className="field border-white sm:max-w-60" />
        <button disabled={busy} className="button-light whitespace-nowrap">{busy ? "Starting the demo" : "Try the demo"}</button>
      </div>
      <p id="demo-error" role="alert" className="error">{message}</p>
      <p id="demo-note" className="text-sm text-sign-soft">No account needed. Your work stays in this browser, and your name goes in the history of changes.</p>
    </form>
  );
}

export function SignInForm() {
  const { message, busy, signIn } = useSignIn();
  const start = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void signIn(event.currentTarget, async (auth, data) => {
      const email = String(data.get("email")).trim();
      const password = String(data.get("password"));
      if (!email || !password) return "Type the email and the password.";
      const { error } = await auth.signInWithPassword({ email, password });
      if (!error) return null;
      return error.code === "invalid_credentials" ? "That email and password do not match. Check the login in the README." : "Signing in did not work. Please try again in a minute.";
    });
  };
  return (
    <form onSubmit={start} noValidate className="grid gap-4 pt-3 sm:grid-cols-2">
      <LoginField name="email" label="Email" type="email" autoComplete="username" />
      <LoginField name="password" label="Password" type="password" autoComplete="current-password" />
      <LoginField name="name" label="Your name" autoComplete="given-name" maxLength={40} />
      <button disabled={busy} className="button-ghost self-end">{busy ? "Signing in" : "Sign in"}</button>
      <p role="alert" className="error sm:col-span-2">{message}</p>
    </form>
  );
}

function LoginField({ label, name, ...input }: { label: string; name: string } & React.ComponentProps<"input">) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={`login-${name}`} className="font-semibold">{label}</label>
      <input id={`login-${name}`} name={name} className="field border-white" {...input} />
    </div>
  );
}
