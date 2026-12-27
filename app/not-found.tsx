import Link from "next/link";
import { Logo } from "@/components/logo";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-6xl flex-col items-start justify-center gap-4 px-4 sm:px-6">
      <Logo className="size-10" />
      <h1>There is no page here</h1>
      <p className="text-lg text-muted">The address may be old or mistyped.</p>
      <Link href="/" className="button">Go to the start</Link>
    </main>
  );
}
