import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { Examples } from "@/components/start/examples";
import { OneHouse } from "@/components/start/one-house";
import { DemoForm, SignInForm } from "@/components/start/sign-in";
import { Town } from "@/components/start/town";
import { getUser } from "@/lib/server/session";

const COUNTS = [["187", "rows in"], ["120", "houses out"], ["105", "ready"], ["15", "waiting for you"]];

export default async function StartPage() {
  if (await getUser()) redirect("/imports");
  return (
    <main>
      <section className="grid bg-sign lg:min-h-dvh lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]">
        <div className="on-sign flex flex-col px-5 py-6 text-white sm:px-10 sm:py-8 xl:pr-16 xl:pl-[max(2.5rem,calc(50vw-42rem))]">
          <p className="flex items-center gap-3 font-sign text-xl font-extrabold tracking-tight"><Logo className="size-9" /> Clean Title</p>
          <div className="my-auto flex max-w-xl flex-col pt-10 pb-6 sm:py-14">
            <h1 className="text-5xl leading-[0.98] font-black tracking-[-0.035em] sm:text-6xl xl:text-7xl">Turn messy property files into one clean list</h1>
            <p className="mt-6 mb-9 max-w-md text-lg text-sign-soft">
              Clean Title joins rows for the same house, fixes what it can explain, and asks you about the rest.
            </p>
            <DemoForm />
            <details className="mt-6 border-t border-white/25 pt-2">
              <summary className="flex min-h-11 w-fit items-center font-semibold underline decoration-white/50 underline-offset-4 hover:decoration-white">Sign in with the shared login</summary>
              <SignInForm />
            </details>
          </div>
        </div>
        <div className="relative h-96 overflow-hidden sm:h-[32rem] lg:h-auto">
          <Town className="absolute inset-0 size-full" />
          <div className="absolute inset-x-4 bottom-4 sm:inset-x-auto sm:right-8 sm:bottom-8">
            <dl aria-label="The sample file" className="grid grid-cols-4 gap-x-4 rounded-xl bg-white px-4 py-3 shadow-lift sm:gap-x-7 sm:px-6 sm:py-4">
              {COUNTS.map(([number, label], i) => (
                <div key={label} className="flex flex-col-reverse justify-end">
                  <dt className="text-xs text-muted sm:text-sm">{label}</dt>
                  <dd className={`font-sign text-2xl leading-none font-extrabold sm:text-4xl ${i === 3 ? "text-waiting-ink" : i === 2 ? "text-ready" : ""}`}>{number}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>
      <OneHouse />
      <Examples />
    </main>
  );
}
