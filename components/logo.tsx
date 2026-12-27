/** Four lots on a map: three ready, one waiting. */
export function Logo({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={className}>
      <rect x="1" y="1" width="14" height="14" rx="2.5" className="fill-ready" />
      <rect x="17" y="1" width="14" height="14" rx="2.5" className="fill-ready" />
      <rect x="1" y="17" width="14" height="14" rx="2.5" className="fill-ready" />
      <rect x="17" y="17" width="14" height="14" rx="2.5" className="fill-waiting" />
      <circle cx="24" cy="24" r="3" fill="#fff" />
    </svg>
  );
}
