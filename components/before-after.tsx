import { Icon } from "./icons";

/** The old value crossed out, then the new one. Extra spaces stay visible, because they are often the problem. */
export function BeforeAfter({ from, to }: { from: string | null; to: string | null }) {
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-2">
      {from ? (
        <del className="rounded bg-waiting-soft px-1.5 whitespace-pre-wrap text-waiting-ink"><span className="sr-only">Was: </span>{from}</del>
      ) : (
        <span className="text-muted">Empty</span>
      )}
      <Icon name="arrow" className="size-[0.95em] self-center text-muted" />
      {to ? <ins className="font-semibold no-underline"><span className="sr-only">Now: </span>{to}</ins> : <span className="text-muted">Left blank</span>}
    </span>
  );
}
