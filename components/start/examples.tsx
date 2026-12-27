import { BeforeAfter } from "@/components/before-after";
import { Lot } from "@/components/lot";

// Every one of these is a real case in the sample file.
const FIXED = [
  { from: "Kansas Cty", to: "Kansas City", why: "Not a real city, and one letter away from only one we know." },
  { from: "$144,000.0", to: "$144,000", why: "The same number, written as text." },
  { from: "1238 ASH DR", to: "1238 Ash Dr", why: "The same street in one style, so repeated houses can be found." },
];
const ASKED = [
  { what: "$12", where: "234 Poplar St, Houston", why: "The price is hard to believe, and this house has no other row." },
  { what: "$322,000 or $341,000", where: "4347 Ash Ave, Indianapolis", why: "Two sources disagree. A person picks, and later files cannot undo it." },
];

export function Examples() {
  return (
    <section aria-labelledby="examples" className="bg-ground">
      <div className="px-5 sm:px-10 xl:px-[max(2.5rem,calc(50vw-42rem))] py-16 sm:py-28">
        <h2 id="examples" className="max-w-3xl text-4xl leading-[1.05] sm:text-5xl sm:leading-[1.05]">One safe answer gets fixed. Anything else waits for you.</h2>
        <div className="mt-10 grid gap-14 lg:mt-14 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
          <div>
            <h3 className="flex items-center gap-3 font-sign text-xl font-extrabold"><Lot status="ready" className="size-8" /> Fixed, with the reason</h3>
            <ul className="mt-4">
              {FIXED.map(({ from, to, why }) => (
                <li key={from} className="border-t border-edge/40 py-5">
                  <p className="text-xl sm:text-2xl"><BeforeAfter from={from} to={to} /></p>
                  <p className="mt-1.5 text-muted">{why}</p>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="flex items-center gap-3 font-sign text-xl font-extrabold"><Lot status="waiting" className="size-8" /> Asked, never guessed</h3>
            <ul className="mt-4">
              {ASKED.map(({ what, where, why }) => (
                <li key={what} className="border-t border-edge/40 py-5">
                  <p className="font-sign text-4xl leading-none font-black tracking-[-0.03em] text-waiting-ink sm:text-5xl">{what}</p>
                  <p className="mt-3 font-semibold">{where}</p>
                  <p className="mt-0.5 text-muted">{why}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-12 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-edge/40 pt-8">
          <a href="#demo-name" className="button">Try the demo</a>
          <p className="text-sm text-muted">All sample data is made up. <a className="link" href="https://github.com/moaizattiq/clean-title">See the code</a></p>
        </div>
      </div>
    </section>
  );
}
