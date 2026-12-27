const PATHS = {
  arrow: "M4 10h12M11 5l5 5-5 5",
  upload: "M10 13V4M6 8l4-4 4 4M4 13v3h12v-3",
  download: "M10 4v9M6 9l4 4 4-4M4 16h12",
  warning: "M10 3.5 18 17H2L10 3.5ZM10 8.5v4M10 14.6v.2",
  check: "m4 10.5 4 4 8-9",
  search: "M9 15A6 6 0 1 0 9 3a6 6 0 0 0 0 12ZM13.5 13.5 17 17",
  back: "M16 10H4M9 5l-5 5 5 5",
};

export function Icon({ name, className = "size-5" }: { name: keyof typeof PATHS; className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"
      aria-hidden className={`shrink-0 ${className}`}>
      <path d={PATHS[name]} />
    </svg>
  );
}
