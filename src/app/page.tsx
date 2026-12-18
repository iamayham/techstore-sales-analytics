import { CategoryTable } from "@/components/CategoryTable";
import { EmptyState } from "@/components/EmptyState";
import { FiltersForm } from "@/components/FiltersForm";
import { InsightPanel } from "@/components/InsightPanel";
import { KpiCards } from "@/components/KpiCards";
import { MonthlySales } from "@/components/MonthlySales";
import { getDashboardData } from "@/lib/dashboard";
import { getReadOnlyDb } from "@/lib/db";
import { parseFilters } from "@/lib/filters";
import { fmt } from "@/lib/format";
import type { CategoryRow } from "@/lib/queries";
import type { Insight } from "@/lib/insight";
import { getDatasetMeta, getFilterOptions } from "@/lib/queries";

// Metrics are queried from SQLite on every request, using the filters in the URL.
export const dynamic = "force-dynamic";

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

function shortDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

function DemoBadge({ asOf }: { asOf?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-alert/60 bg-alert-wash px-2.5 py-0.5 text-xs font-semibold text-alert-ink">
      <span className="h-1.5 w-1.5 rounded-full bg-alert" aria-hidden="true" />
      Demo data
      {asOf && <span className="font-normal">· as of {new Date(`${asOf}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}</span>}
    </span>
  );
}

function ReturnSpotlight({ row, insight }: { row: CategoryRow; insight: Extract<Insight, { kind: "high-return" }> }) {
  const bars = [
    { label: row.name, rate: row.unit_return_rate, fill: "bg-amber-300" },
    { label: "Store average", rate: row.baseline_rate, fill: "bg-teal-300" },
  ];
  const scale = Math.max(...bars.map(({ rate }) => rate ?? 0), 0.01);
  return (
    <section aria-labelledby="return-spotlight" className="grid overflow-hidden rounded-xl border border-slate-800 bg-[#162440] text-white lg:grid-cols-[1.1fr_0.9fr]">
      <div className="min-w-0 p-5 sm:p-7">
        <p className="text-xs font-bold uppercase tracking-[0.17em] text-teal-200">Key finding · filtered results</p>
        <h2 id="return-spotlight" className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{row.name} returns stand out</h2>
        <p className="num mt-3 max-w-xl text-sm leading-6 text-slate-200">
          {row.category_count > 1 && <><strong className="text-white">#{row.sales_rank} by net sales</strong> · </>}
          {fmt.money(row.net_sales_cents)} in net sales, with {fmt.int(row.returned_units)} of {fmt.int(row.units_sold)} units returned.
        </p>
        <p className="mt-4 max-w-xl border-t border-white/15 pt-3 text-xs leading-5 text-slate-300">{insight.nextStep}</p>
      </div>
      <div className="min-w-0 border-t border-white/15 bg-slate-950/25 p-5 sm:p-7 lg:border-t-0 lg:border-l">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">Unit return rate</h3>
          <span className="num rounded border border-amber-300/35 px-2 py-1 text-xs font-semibold text-amber-200">{fmt.ratio(row.rate_vs_baseline)} store average</span>
        </div>
        <dl className="mt-4 space-y-3">
          {bars.map(({ label, rate, fill }) => (
            <div key={label} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5">
              <dt className="text-xs font-medium text-slate-200">{label}</dt>
              <dd className="num text-sm font-bold">{fmt.percent(rate)}</dd>
              <dd className="col-span-2 h-1.5 overflow-hidden rounded-full bg-white/15" aria-hidden="true">
                <div className={`h-full rounded-full ${fill}`} style={{ width: `${(rate ?? 0) / scale * 100}%` }} />
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-xs leading-5 text-slate-300">The store benchmark uses all categories for the selected dates.</p>
      </div>
    </section>
  );
}

export default async function DashboardPage({ searchParams }: PageProps) {
  const db = getReadOnlyDb();

  if (!db) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16">
        <h1 className="text-2xl font-semibold">TechStore Sales Analytics</h1>
        <p className="mt-3 text-ink-soft">
          The demo database hasn&apos;t been created yet. Run <code className="rounded bg-card px-1.5 py-0.5">npm run db:seed</code> and reload.
        </p>
      </main>
    );
  }

  const options = getFilterOptions(db);
  const meta = getDatasetMeta(db);
  const filters = parseFilters(await searchParams, options);
  const data = getDashboardData(db, filters);
  const { insight } = data;
  const focus = insight.kind === "high-return" ? data.categories.find((row) => row.slug === insight.categorySlug) : undefined;
  const emptyReason = filters.categories.length === 0 ? "no-categories" : data.kpis.completed_orders === 0 ? "no-orders" : null;
  const range =
    filters.startMonth === filters.endMonth
      ? fmt.month(filters.startMonth, "long")
      : `${fmt.month(filters.startMonth)} – ${fmt.month(filters.endMonth)}`;

  return (
    <main className="mx-auto max-w-6xl px-4 pb-14 pt-7 sm:px-6 sm:pt-9 lg:px-8">
      <header className="border-b border-line pb-4">
        <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
          <p className="text-xs font-bold uppercase tracking-[0.17em] text-sales-ink">TechStore / Retail analysis</p>
          <DemoBadge asOf={meta.as_of} />
        </div>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Sales Analytics</h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-6 text-ink-soft">
          Which product categories sell well but have unusually high return rates?
        </p>
      </header>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-ink-soft" aria-live="polite">
          <span className="font-semibold text-ink">{range}</span>
          {" · "}
          {filters.categories.length === options.categories.length
            ? "All categories"
            : `${filters.categories.length} of ${options.categories.length} categories`}
        </p>
        <a href="#filters" className="text-sm font-semibold text-sales-ink underline underline-offset-4">Change filters</a>
      </div>

      {!emptyReason && focus && insight.kind === "high-return" && (
        <div className="mt-3"><ReturnSpotlight row={focus} insight={insight} /></div>
      )}

      {!emptyReason && <div className="mt-4"><KpiCards kpis={data.kpis} /></div>}

      <div id="filters" className="mt-4 scroll-mt-4">
        <FiltersForm key={JSON.stringify(filters)} options={options} filters={filters} />
      </div>

      {emptyReason ? (
        <div className="mt-4"><EmptyState reason={emptyReason} /></div>
      ) : (
        <div className="mt-4 flex flex-col gap-4 sm:gap-6">
          <div className={`grid gap-4 sm:gap-6 ${insight.kind === "none-flagged" ? "lg:grid-cols-3" : ""}`}>
            <div className={insight.kind === "none-flagged" ? "lg:col-span-2" : undefined}>
              <MonthlySales
                rows={data.monthly}
                cutoffNote={
                  meta.as_of && filters.endMonth === options.months[options.months.length - 1]
                    ? { month: filters.endMonth, asOf: shortDate(meta.as_of) }
                    : null
                }
              />
            </div>
            {insight.kind === "none-flagged" && <InsightPanel insight={insight} />}
          </div>
          {insight.kind === "high-return" && insight.note && (
            <p className="text-sm leading-6 text-ink-soft">{insight.note}</p>
          )}
          <CategoryTable rows={data.categories} rule={data.rule} baselineRate={data.baselineRate} />
        </div>
      )}

      <footer className="mt-10 border-t border-line pt-4 text-xs leading-5 text-ink-soft">
        Synthetic demo data from a seeded generator (seed {meta.seed ?? "?"}). Product and brand names are made up.
        Not real TechStore sales. All figures are computed in SQL on the server.
      </footer>
    </main>
  );
}
