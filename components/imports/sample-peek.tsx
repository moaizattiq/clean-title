// A few cells of the sample file, exactly as written there. The doubtful ones are marked.
const ROWS = [
  { number: 5, address: "9678 Magnolia Ct", city: "Atlanta", price: "$144,000.0", date: "02-04-2026" },
  { number: 7, address: "9209 Willow Ct", city: "KANSAS CITY", price: "135000", date: "2026-11-22" },
  { number: 17, address: "1431 Oak Blvd", city: "Atlanta", price: "9999999", date: "2026/11/08", doubtful: true },
  { number: 102, address: "234 Poplar St", city: "HOUSTON", price: "12", date: "2026/07/03", doubtful: true },
];

export function SamplePeek() {
  return (
    <table className="w-full overflow-hidden rounded-md bg-white text-left text-sm">
      <caption className="sr-only">Four rows of the sample file</caption>
      <thead className="text-muted">
        <tr className="border-b border-line">
          <th className="hidden py-2 pl-3 font-medium sm:table-cell">Row</th>
          <th className="py-2 pr-2 pl-3 font-medium">address</th>
          <th className="px-2 font-medium">city</th>
          <th className="px-2 font-medium">list_price</th>
          <th className="hidden pr-3 pl-2 font-medium sm:table-cell">listed_date</th>
        </tr>
      </thead>
      <tbody>
        {ROWS.map((row) => (
          <tr key={row.number} className="border-b border-line last:border-0">
            <td className="hidden pl-3 text-muted sm:table-cell">{row.number}</td>
            <td className="py-2.5 pr-2 pl-3">{row.address}</td>
            <td className="px-2">{row.city}</td>
            <td className="px-2">{row.doubtful ? <mark className="rounded-sm bg-waiting-soft px-1.5 py-0.5 font-medium text-waiting-ink">{row.price}</mark> : row.price}</td>
            <td className="hidden pr-3 pl-2 whitespace-nowrap sm:table-cell">{row.date}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
