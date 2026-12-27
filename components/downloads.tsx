import { Icon } from "./icons";

const FILES = [
  { href: "/export/houses", short: "Clean list", full: "Download clean list" },
  { href: "/export/changes", short: "Change log", full: "Download change log" },
];

export function Downloads({ main = false, onSign = false }: { main?: boolean; onSign?: boolean }) {
  return (
    <div className="grid grid-cols-2 gap-3 max-sm:w-full sm:flex">
      {FILES.map(({ href, short, full }, i) => (
        <a key={href} href={href} download aria-label={full} className={`${main && i === 0 ? (onSign ? "button-light" : "button") : onSign ? "button-ghost" : "button-plain"} max-sm:px-2`}>
          <Icon name="download" /> <span className="sm:hidden">{short}</span><span className="hidden sm:inline">{full}</span>
        </a>
      ))}
    </div>
  );
}
