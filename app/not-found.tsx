import Link from "next/link";
import { Logo } from "@/components/logo";
import { Scene } from "@/components/scene";

export default function NotFound() {
  return (
    <main className="on-sign grid min-h-dvh grid-rows-[1fr_auto] bg-sign text-white">
      <div className="flex flex-col items-start justify-center gap-5 px-5 py-12 sm:px-10 xl:px-[max(2.5rem,calc(50vw-42rem))]">
        <p className="mb-6 flex items-center gap-3 font-sign text-xl font-extrabold tracking-tight"><Logo className="size-9" /> Clean Title</p>
        <h1 className="text-5xl sm:text-7xl">There is no page here</h1>
        <p className="text-lg text-sign-soft">The address may be old or mistyped.</p>
        <Link href="/" className="button-light mt-2">Go to the start</Link>
      </div>
      <Scene status="waiting" type="S" seed={5} wide className="h-34 w-full sm:h-72" />
    </main>
  );
}
