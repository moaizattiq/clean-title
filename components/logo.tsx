/** Four lots on a green sign: three ready, one with a road-work sign. */
export function Logo({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={className}>
      <rect width="32" height="32" rx="7" fill="#07432f" />
      <path d="M6 7.5A1.5 1.5 0 0 1 7.5 6H15v9H6ZM17 6h7.5A1.5 1.5 0 0 1 26 7.5V15h-9ZM6 17h9v9H7.5A1.5 1.5 0 0 1 6 24.5Z" fill="#fff" />
      <path d="m21.7 15.9 5.8 5.8-5.8 5.8-5.8-5.8Z" fill="#ff7a1a" />
    </svg>
  );
}
