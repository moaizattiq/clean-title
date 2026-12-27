import { redirect } from "next/navigation";
import { StartForm } from "@/components/start-form";
import { getUser } from "@/lib/server/session";

export default async function StartPage() {
  if (await getUser()) redirect("/imports");
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center gap-6 px-4 py-10">
      <h1 className="text-4xl font-bold">Clean Title</h1>
      <p className="max-w-prose text-lg">
        Drop in a messy property file. Clean Title joins duplicate houses, fixes what it can explain, and asks you about the rest.
      </p>
      <StartForm />
    </main>
  );
}
