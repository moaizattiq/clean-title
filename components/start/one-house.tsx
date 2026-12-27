import { Lot } from "@/components/lot";
import { Scene } from "@/components/scene";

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
    <section aria-labelledby="one-house" className="grid items-end px-5 sm:px-10 xl:px-[max(2.5rem,calc(50vw-42rem))] pt-20 pb-16 sm:pt-28 sm:pb-28 lg:grid-cols-[minmax(0,1fr)_7rem_minmax(0,1.1fr)]">
      <div>
        <h2 id="one-house" className="text-4xl leading-[1.05] sm:text-5xl sm:leading-[1.05]">Three rows, three sources, one house</h2>
        <p className="mt-4 mb-10 max-w-md text-lg text-muted lg:mb-14">We did not believe $9,999,999, and the other two rows agree on $128,000.</p>
        <table className="w-full text-left text-sm sm:text-base">
          <caption className="sr-only">Three rows of the sample file for the same house</caption>
          <thead className="text-sm text-muted">
            <tr>
              <th className="pb-2 pl-3 font-medium">Row</th><th className="px-2 pb-2 font-medium">Source</th>
              <th className="hidden px-2 pb-2 font-medium sm:table-cell">Listed</th><th className="pr-4 pb-2 pl-2 text-right font-medium">Price</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row.number} className="h-16 border-y border-line sm:h-18">
                <td className="w-14 bg-ground pl-3 text-muted">{row.number}</td>
                <td className="px-2 sm:px-3">{row.source}</td>
                <td className="hidden px-2 whitespace-nowrap sm:table-cell">{row.date}</td>
                <td className="pr-4 pl-2 text-right text-lg font-semibold">
                  {row.price === "9999999" ? <del className="rounded bg-waiting-soft px-2 py-1 text-waiting-ink decoration-2">{row.price}</del> : row.price}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <svg viewBox="0 0 112 216" preserveAspectRatio="none" aria-hidden className="hidden h-54 w-full lg:block" fill="none" stroke="#0b5a41" strokeWidth="2.5">
        <path d="M0 36C64 36 48 108 112 108M0 180C64 180 48 108 112 108" />
        <path d="M0 108H112" stroke="#dc5a00" strokeDasharray="5 7" />
      </svg>
      <svg viewBox="0 0 300 56" preserveAspectRatio="none" aria-hidden className="h-14 w-full lg:hidden" fill="none" stroke="#0b5a41" strokeWidth="2.5">
        {[50, 250].map((x) => <path key={x} d={`M${x} 0C${x} 34 150 22 150 56`} vectorEffect="non-scaling-stroke" />)}
        <path d="M150 0v56" stroke="#dc5a00" strokeDasharray="5 6" vectorEffect="non-scaling-stroke" />
      </svg>

      <div className="overflow-hidden rounded-2xl bg-white shadow-lift ring-1 ring-line">
        <Scene status="ready" type="S" seed={42} className="h-44 w-full sm:h-56" />
        <div className="p-5 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
            <div>
              <p className="font-sign text-2xl leading-tight font-extrabold">3240 Elm Ct</p>
              <p className="text-muted">Kansas City, MO 64167</p>
            </div>
            <p className="flex items-center gap-2 font-semibold text-ready"><Lot status="ready" /> Ready</p>
          </div>
          <p className="mt-5 font-sign text-6xl leading-none font-black tracking-[-0.03em] sm:text-7xl">$128,000</p>
          <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3">
            {FACTS.map(([label, value]) => (
              <div key={label}><dt className="text-sm text-muted">{label}</dt><dd className="font-semibold">{value}</dd></div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
