import Link from "next/link";

export function EmptyState({ reason }: { reason: "no-categories" | "no-orders" }) {
  return (
    <section
      role="status"
      className="flex flex-col items-center rounded-2xl border border-dashed border-line bg-card px-6 py-14 text-center"
    >
      <svg viewBox="0 0 48 48" className="h-10 w-10 text-ink-soft" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <rect x="6" y="10" width="36" height="28" rx="4" />
        <path d="M14 30v-6M22 30v-10M30 30v-4M38 30" strokeLinecap="round" />
      </svg>
      <h2 className="mt-4 text-lg font-semibold">
        {reason === "no-categories" ? "No categories selected" : "No completed orders for these filters"}
      </h2>
      <p className="mt-2 max-w-md text-sm leading-6 text-ink-soft">
        {reason === "no-categories"
          ? "Pick at least one category above, then apply the filters to see sales and returns."
          : "Try a wider date range or more categories. Cancelled and in-progress orders are not counted."}
      </p>
      <Link
        href="/"
        scroll={false}
        className="mt-5 inline-flex min-h-10 items-center rounded-lg border border-line px-4 text-sm font-medium hover:bg-paper"
      >
        Reset filters
      </Link>
    </section>
  );
}
