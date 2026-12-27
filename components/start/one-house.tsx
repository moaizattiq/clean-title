import { Lot } from "@/components/lot";

// These three rows are in the sample file, exactly as written here.
const ROWS = [
  { number: 73, source: "county_records", date: "07-10-2026", price: "128000" },
  { number: 89, source: "LEGACY", date: "2026-12-25", price: "9999999" },
  { number: 151, source: "manual entry", date: "15-01-2026", price: "128000" },
];

const FACTS = [["Size", "1,071 sq ft"], ["Beds", "3"], ["Baths", "2"], ["Listed", "Dec 25, 2026"]];

/** Three rows of the sample file becoming one house. */
export function OneHouse() {
  return (
    <figure className="flex w-full max-w-xl flex-col">
      <figcaption className="mb-3 font-medium">Three rows, three sources, one house</figcaption>

      <table className="w-full overflow-hidden rounded-lg bg-white text-left text-sm sm:text-base">
        <thead className="text-xs text-muted sm:text-sm">
          <tr className="border-b border-line">
            <th className="hidden py-2 pl-4 font-medium sm:table-cell">Row</th>
            <th className="py-2 pr-2 pl-3 font-medium sm:pl-2">Source</th>
            <th className="px-2 font-medium">Listed</th>
            <th className="pr-3 pl-2 text-right font-medium sm:pr-4">Price</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row) => (
            <tr key={row.number} className="border-b border-line last:border-0">
              <td className="hidden pl-4 text-muted sm:table-cell">{row.number}</td>
              <td className="py-2.5 pr-2 pl-3 sm:pl-2">{row.source}</td>
              <td className="px-2 whitespace-nowrap">{row.date}</td>
              <td className="pr-3 pl-2 text-right sm:pr-4">
                {row.price === "9999999" ? (
                  <del className="rounded-sm bg-waiting-soft px-1.5 py-0.5 text-waiting-ink decoration-2">{row.price}</del>
                ) : row.price}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <svg viewBox="0 0 300 64" preserveAspectRatio="none" aria-hidden className="h-14 w-full text-ready sm:h-18" fill="none" stroke="currentColor">
        {[60, 150, 240].map((x) => (
          <path key={x} d={`M${x} 0 C ${x} 38, 150 26, 150 64`} strokeWidth="2" vectorEffect="non-scaling-stroke" />
        ))}
      </svg>

      <div className="rounded-lg border-2 border-ready bg-white p-4 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-lg font-bold sm:text-xl">3240 Elm Ct</p>
            <p className="text-muted">Kansas City, MO 64167</p>
          </div>
          <p className="flex items-center gap-2 font-semibold text-ready"><Lot status="ready" /> Ready</p>
        </div>
        <p className="mt-4 text-5xl font-extrabold tracking-tight sm:text-6xl">$128,000</p>
        <dl className="mt-4 flex flex-wrap gap-x-7 gap-y-2">
          {FACTS.map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 border-t border-line pt-4 text-sm sm:text-base">
          We did not believe $9,999,999, and the other two rows agree on $128,000.
        </p>
      </div>
    </figure>
  );
}
