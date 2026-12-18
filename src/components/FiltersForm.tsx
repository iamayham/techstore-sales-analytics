import Form from "next/form";
import Link from "next/link";
import type { FilterOptions, Filters } from "@/lib/filters";
import { fmt } from "@/lib/format";

export function FiltersForm({ options, filters }: { options: FilterOptions; filters: Filters }) {
  const selectClass =
    "mt-1 block w-full rounded-lg border border-line bg-card px-3 py-2 text-sm text-ink shadow-none focus-visible:border-ink";
  return (
    <Form action="/" scroll={false} className="rounded-md border border-line bg-card p-4 sm:p-5" aria-label="Dashboard filters">
      <input type="hidden" name="applied" value="1" />
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:gap-6">
        <fieldset className="grid grid-cols-2 gap-3 lg:w-80 lg:shrink-0">
          <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-soft">Order date</legend>
          <label className="text-sm font-medium">
            From
            <select name="from" defaultValue={filters.startMonth} className={selectClass}>
              {options.months.map((m) => (
                <option key={m} value={m}>{fmt.month(m)}</option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium">
            To
            <select name="to" defaultValue={filters.endMonth} className={selectClass}>
              {options.months.map((m) => (
                <option key={m} value={m}>{fmt.month(m)}</option>
              ))}
            </select>
          </label>
        </fieldset>

        <fieldset className="min-w-0 flex-1">
          <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">Categories</legend>
          <div className="flex flex-wrap gap-2">
            {options.categories.map((c) => (
              <label key={c.slug} className="relative">
                <input
                  type="checkbox"
                  name="category"
                  value={c.slug}
                  defaultChecked={filters.categories.includes(c.slug)}
                  className="peer sr-only"
                />
                <span className="inline-flex min-h-9 cursor-pointer select-none items-center gap-1.5 rounded border border-line bg-paper px-3 text-sm text-ink-soft transition-colors peer-checked:border-sales/40 peer-checked:bg-sales/10 peer-checked:text-sales-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink">
                  {c.name}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex gap-2 lg:shrink-0">
          <button
            type="submit"
            className="min-h-10 flex-1 rounded-lg bg-ink px-5 text-sm font-semibold text-white hover:bg-ink/90 lg:flex-none"
          >
            Apply filters
          </button>
          <Link
            href="/"
            scroll={false}
            className="inline-flex min-h-10 items-center justify-center rounded-lg border border-line px-4 text-sm font-medium text-ink hover:bg-paper"
          >
            Reset
          </Link>
        </div>
      </div>
    </Form>
  );
}
