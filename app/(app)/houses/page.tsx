import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Downloads } from "@/components/downloads";
import { FILTERS, housesHref, matchesSearch } from "@/components/houses/filters";
import { HouseList } from "@/components/houses/house-list";
import { Icon } from "@/components/icons";
import { getDb } from "@/db";
import { count, formatNumber } from "@/lib/format";
import { requireUser } from "@/lib/server/session";
import { loadWorkspace } from "@/lib/server/workspace";

export const metadata: Metadata = { title: "Houses" };

const PAGE_SIZE = 50;

export default async function HousesPage({ searchParams }: PageProps<"/houses">) {
  const user = await requireUser();
  const params = await searchParams;
  const { houses } = await loadWorkspace(getDb(), user.id);

  if (houses.length === 0) {
    return (
      <div className="flex max-w-prose flex-col items-start gap-4">
        <h1>No houses yet</h1>
        <p className="text-lg text-muted">Houses show up here after you accept a file.</p>
        <Link href="/imports" className="button">Go to imports</Link>
      </div>
    );
  }

  const q = typeof params.q === "string" ? params.q.slice(0, 100) : "";
  const filter = FILTERS.find(({ id }) => id === params.show) ?? FILTERS[0];
  const searched = houses.filter((house) => matchesSearch(house, q));
  const found = searched.filter(filter.has).sort((a, b) => a.address.localeCompare(b.address, "en", { numeric: true }));
  const pages = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Math.trunc(Number(params.page)) || 1));
  const first = (page - 1) * PAGE_SIZE;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <h1>Houses</h1>
        <Downloads />
      </div>
      <section aria-label="Find houses" className="flex flex-col gap-5">
        <Form action="/houses" role="search" className="flex max-w-xl gap-3">
          <label htmlFor="q" className="sr-only">Search by address, city or ZIP</label>
          <input key={q} id="q" name="q" type="search" defaultValue={q} placeholder="Address, city or ZIP" className="field" />
          {filter.id !== "all" && <input type="hidden" name="show" value={filter.id} />}
          <button className="button-plain"><Icon name="search" /> Search</button>
        </Form>
        <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
          {FILTERS.map(({ id, label, has }) => (
            <Link key={id} href={housesHref({ q, show: id })} aria-current={id === filter.id ? "true" : undefined} scroll={false}
              className="flex min-h-11 items-center gap-2 rounded-lg border border-line px-2.5 font-semibold hover:border-sign sm:px-3.5 aria-[current]:border-sign aria-[current]:bg-sign aria-[current]:text-white">
              {label} <span className="font-normal">{formatNumber(searched.filter(has).length)}</span>
            </Link>
          ))}
        </nav>
      </section>
      <section aria-label="Results" className="flex flex-col gap-4">
        <p role="status" className="text-muted">
          {found.length === 0 ? "No house matches." : pages === 1 ? count(found.length, "house") : `${formatNumber(first + 1)} to ${formatNumber(Math.min(first + PAGE_SIZE, found.length))} of ${count(found.length, "house")}`}
        </p>
        {found.length > 0 ? <HouseList houses={found.slice(first, first + PAGE_SIZE)} /> : <Link href="/houses" className="button-plain self-start">Show every house</Link>}
        {pages > 1 && (
          <nav aria-label="Pages" className="flex items-center gap-3">
            {page > 1 && <Link href={housesHref({ q, show: filter.id, page: page - 1 })} className="button-plain">Previous</Link>}
            <span className="text-muted">Page {page} of {pages}</span>
            {page < pages && <Link href={housesHref({ q, show: filter.id, page: page + 1 })} className="button-plain">Next</Link>}
          </nav>
        )}
      </section>
    </>
  );
}
