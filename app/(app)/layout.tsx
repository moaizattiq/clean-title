import Link from "next/link";
import { requireUser } from "@/lib/server/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <>
      <header className="border-b border-line">
        <nav aria-label="Main" className="mx-auto flex max-w-4xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/imports" className="font-bold">Clean Title</Link>
          <Link href="/imports">Imports</Link>
          <Link href="/review">Review</Link>
          <span className="ml-auto text-sm">{user.name}</span>
        </nav>
      </header>
      <main className="mx-auto flex max-w-4xl flex-col gap-8 px-4 py-8">{children}</main>
    </>
  );
}
