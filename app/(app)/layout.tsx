import Link from "next/link";
import { Account } from "@/components/account";
import { Logo } from "@/components/logo";
import { MainNav } from "@/components/main-nav";
import { requireUser } from "@/lib/server/session";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  return (
    <>
      <a href="#main" className="button-light fixed top-2 left-2 z-30 -translate-y-20 focus:translate-y-0">Skip to the page</a>
      <header className="on-sign bg-sign text-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:gap-6 sm:px-6">
          <Link href="/imports" className="flex min-h-11 min-w-11 items-center gap-2.5 font-sign text-xl font-extrabold tracking-tight">
            <Logo /> <span className="sr-only sm:not-sr-only">Clean Title</span>
          </Link>
          <MainNav />
          <div className="ml-auto"><Account name={user.name} isDemo={user.isDemo} /></div>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto flex max-w-7xl flex-col gap-14 overflow-x-clip px-4 pt-8 pb-20 outline-none sm:px-6 sm:pt-12">{children}</main>
    </>
  );
}
