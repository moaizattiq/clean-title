// A few cells of the sample file, exactly as written there. The doubtful ones are marked.
const ROWS = [
  { number: 5, address: "9678 Magnolia Ct", city: "Atlanta", price: "$144,000.0", date: "02-04-2026" },
  { number: 7, address: "9209 Willow Ct", city: "KANSAS CITY", price: "135000", date: "2026-11-22" },
  { number: 17, address: "1431 Oak Blvd", city: "Atlanta", price: "9999999", date: "2026/11/08", doubtful: true },
  { number: 102, address: "234 Poplar St", city: "HOUSTON", price: "12", date: "2026/07/03", doubtful: true },
];

/** Drawn like a spreadsheet, because that is where these files come from. */
export function SamplePeek() {
  const cell = "border-r border-b border-line px-2.5 py-2.5 last:border-r-0 sm:px-3";
  return (
    <div className="overflow-hidden rounded-xl bg-white shadow-lift ring-1 ring-line">
      <table className="w-full border-separate border-spacing-0 text-left text-sm">
        <caption className="sr-only">Four rows of the sample file</caption>
        <thead className="bg-street/60">
          <tr>
            <th className={`${cell} hidden w-12 font-medium text-muted sm:table-cell`}><span className="sr-only">Row</span></th>
            <th className={`${cell} font-semibold`}>address</th>
            <th className={`${cell} font-semibold`}>city</th>
            <th className={`${cell} font-semibold max-sm:border-r-0`}>list_price</th>
            <th className={`${cell} hidden font-semibold sm:table-cell`}>listed_date</th>
          </tr>
        </thead>
        <tbody className="[&>tr:last-child>td]:border-b-0">
          {ROWS.map((row) => (
            <tr key={row.number}>
              <td className={`${cell} hidden bg-street/60 text-right text-muted sm:table-cell`}>{row.number}</td>
              <td className={cell}>{row.address}</td>
              <td className={cell}>{row.city}</td>
              <td className={`${cell} max-sm:border-r-0 ${row.doubtful ? "bg-waiting-soft" : ""}`}>{row.doubtful ? <mark className="bg-transparent font-semibold text-waiting-ink">{row.price}</mark> : row.price}</td>
              <td className={`${cell} hidden whitespace-nowrap sm:table-cell`}>{row.date}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
