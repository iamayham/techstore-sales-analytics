export function AlertIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className={className}>
      <path
        fillRule="evenodd"
        d="M8.48 2.88a1.75 1.75 0 0 1 3.04 0l6.25 11.1A1.75 1.75 0 0 1 16.25 16.6H3.75a1.75 1.75 0 0 1-1.52-2.62l6.25-11.1ZM10 6.5a.85.85 0 0 0-.85.85v3.6a.85.85 0 1 0 1.7 0v-3.6A.85.85 0 0 0 10 6.5Zm0 8.1a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

export function SortIcon({ direction }: { direction: "ascending" | "descending" | "none" }) {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true" className="h-3 w-3 shrink-0">
      <path d="M6 1.5 9 5H3z" fill="currentColor" opacity={direction === "ascending" ? 1 : 0.3} />
      <path d="M6 10.5 3 7h6z" fill="currentColor" opacity={direction === "descending" ? 1 : 0.3} />
    </svg>
  );
}
