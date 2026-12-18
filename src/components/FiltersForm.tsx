import Form from "next/form";
import Link from "next/link";
import type { FilterOptions, Filters } from "@/lib/filters";
import { fmt } from "@/lib/format";

export function FiltersForm({ options, filters }: { options: FilterOptions; filters: Filters }) {
  const selectClass = "mt-1 block min-h-10 w-full rounded border border-line bg-card px-2.5 text-sm text-ink";
  const count = filters.categories.length;
  const categoryLabel = count === options.categories.length ? "All categories" : count === 0 ? "No categories" : count === 1 ? "1 category" : `${count} categories`;

  return (
    <Form action="/" scroll={false} className="rounded-md border border-line bg-card px-3 py-3 sm:px-4" aria-label="Dashboard filters">
      <input type="hidden" name="applied" value="1" />
      <div className="grid gap-3 sm:grid-cols-[minmax(16rem,22rem)_auto_1fr] sm:items-end">
        <fieldset className="grid min-w-0 grid-cols-2 gap-2">
          <legend className="sr-only">Order date</legend>
          {(["from", "to"] as const).map((name) => (
            <label key={name} className="text-xs font-semibold">
              {name === "from" ? "From" : "To"}
              <select name={name} defaultValue={name === "from" ? filters.startMonth : filters.endMonth} className={selectClass}>
                {options.months.map((m) => <option key={m} value={m}>{fmt.month(m)}</option>)}
              </select>
            </label>
          ))}
        </fieldset>

        <div className="flex flex-wrap items-center gap-2 sm:contents">
          <details className="relative mr-auto sm:mr-0">
            <summary className="flex h-10 cursor-pointer items-center rounded border border-line px-3 text-sm font-medium hover:bg-paper">
              <span>{categoryLabel}</span><span className="ml-2 text-xs text-ink-soft" aria-hidden="true">▾</span>
            </summary>
            <fieldset className="absolute left-0 z-20 mt-1 grid w-48 gap-0.5 rounded border border-line bg-card p-2 shadow-sm">
              <legend className="sr-only">Choose product categories</legend>
              {options.categories.map((c) => (
                <label key={c.slug} className="flex min-h-9 cursor-pointer items-center gap-2 rounded px-2 text-sm hover:bg-paper">
                  <input type="checkbox" name="category" value={c.slug} defaultChecked={filters.categories.includes(c.slug)} className="size-4 accent-sales-ink" />
                  {c.name}
                </label>
              ))}
            </fieldset>
          </details>

          <div className="flex items-center gap-2 sm:justify-end">
            <button type="submit" className="min-h-10 rounded bg-ink px-3.5 text-sm font-semibold text-white hover:bg-ink/90">Apply</button>
            <Link href="/" scroll={false} className="inline-flex min-h-10 items-center px-1.5 text-sm font-medium text-sales-ink underline-offset-4 hover:underline">Reset</Link>
          </div>
        </div>
      </div>
    </Form>
  );
}
