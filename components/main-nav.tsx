"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [["/imports", "Imports"], ["/review", "Review"], ["/houses", "Houses"]] as const;

export function MainNav() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="flex self-stretch">
      {LINKS.map(([href, label]) => (
        <Link key={href} href={href} aria-current={path.startsWith(href) ? "page" : undefined}
          className="flex min-h-11 items-center border-b-4 border-transparent px-2.5 pt-1 font-semibold text-sign-soft hover:text-white aria-[current=page]:border-white aria-[current=page]:text-white sm:px-4">
          {label}
        </Link>
      ))}
    </nav>
  );
}
