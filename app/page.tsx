import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { OneHouse } from "@/components/start/one-house";
import { DemoForm, SignInForm } from "@/components/start/sign-in";
import { getUser } from "@/lib/server/session";

export default async function StartPage() {
  if (await getUser()) redirect("/imports");
  return (
    <main className="grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-4 py-6 sm:px-10 sm:py-8 xl:pl-[max(2.5rem,calc(50vw-40rem))]">
        <p className="flex items-center gap-2.5 text-lg font-bold tracking-tight"><Logo /> Clean Title</p>
        <div className="my-auto flex max-w-lg flex-col gap-5 pt-10 pb-8 sm:py-14">
          <h1 className="text-4xl leading-[1.08] font-extrabold tracking-[-0.03em] sm:text-5xl xl:text-6xl">Turn messy property files into one clean list</h1>
          <p className="mb-3 text-lg text-muted">
            Clean Title joins rows for the same house, fixes what it can explain, and asks you about the rest.
          </p>
          <DemoForm />
          <details className="mt-3 border-t border-line pt-1">
            <summary className="flex min-h-11 items-center font-semibold underline decoration-edge underline-offset-4 hover:decoration-ink">Sign in with the shared login</summary>
            <SignInForm />
          </details>
        </div>
      </div>
      <div className="flex items-center justify-center bg-ground px-4 py-10 sm:px-10">
        <OneHouse />
      </div>
    </main>
  );
}
