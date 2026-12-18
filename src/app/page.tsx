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

function ReturnSpotlight({ row, insight }: { row: CategoryRow; insight: Extract<Insight, { kind: "high-return" }> }) {
  const series = [
    { label: row.name, rate: row.unit_return_rate, fill: "bg-alert" },
    { label: "Store average", rate: row.baseline_rate, fill: "bg-slate-400" },
  ];
  const scale = Math.max(...series.map(({ rate }) => rate ?? 0), 0.01);
  return (
    <section aria-labelledby="return-spotlight" className="grid rounded-md border border-line bg-card md:grid-cols-[1.1fr_0.9fr]">
      <div className="min-w-0 p-4 sm:p-5">
        <p className="text-xs font-semibold text-alert-ink">Worth a look</p>
        <h2 id="return-spotlight" className="mt-1 text-xl font-semibold tracking-tight">{row.name} returns stand out</h2>
        <p className="num mt-2 text-sm leading-6 text-ink-soft">
          {row.category_count > 1 && <><strong className="font-semibold text-ink">#{row.sales_rank} by net sales</strong>. </>}
          {fmt.int(row.returned_units)} of {fmt.int(row.units_sold)} units were returned.
        </p>
        <details className="mt-2 text-xs leading-5 text-ink-soft"><summary className="w-fit cursor-pointer font-medium text-sales-ink">What to check</summary><p className="mt-1">{insight.nextStep}</p></details>
      </div>
      <div className="min-w-0 border-t border-line p-4 sm:p-5 md:border-t-0 md:border-l">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-sm font-semibold">Share of units returned</h3>
          <span className="num text-xs font-semibold text-alert-ink">{fmt.ratio(row.rate_vs_baseline)} store average</span>
        </div>
        <dl className="mt-3 space-y-2.5">
          {series.map(({ label, rate, fill }) => (
            <div key={label} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1">
              <dt className="text-xs text-ink-soft">{label}</dt>
              <dd className="num text-sm font-semibold">{fmt.percent(rate)}</dd>
              <dd className="col-span-2 h-1 overflow-hidden bg-slate-100" aria-hidden="true">
                <div className={`h-full ${fill}`} style={{ width: `${(rate ?? 0) / scale * 100}%` }} />
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs leading-5 text-ink-soft">Store average includes all categories for the selected dates.</p>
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
        <div className="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-2">
          <p className="text-sm font-semibold">TechStore <span className="font-normal text-ink-soft">/ Reporting</span></p>
          <p className="num text-xs text-ink-soft">Demo data · SAR{meta.as_of && ` · as of ${shortDate(meta.as_of)}`}</p>
        </div>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">Sales &amp; returns</h1>
        <p className="mt-1.5 text-sm leading-6 text-ink-soft">See what sold and which categories had more returns than usual.</p>
      </header>

      <div id="filters" className="mt-4 scroll-mt-4">
        <FiltersForm key={JSON.stringify(filters)} options={options} filters={filters} />
      </div>

      <p className="mt-4 text-sm text-ink-soft" aria-live="polite">
        <span className="font-semibold text-ink">{range}</span>
        {" · "}
        {filters.categories.length === options.categories.length
          ? "All categories"
          : `${filters.categories.length} of ${options.categories.length} categories`}
      </p>

      {!emptyReason && <div className="mt-2"><KpiCards kpis={data.kpis} /></div>}

      {!emptyReason && focus && insight.kind === "high-return" && (
        <div className="mt-4"><ReturnSpotlight row={focus} insight={insight} /></div>
      )}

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
          <details className="rounded-md border border-line bg-card">
            <summary className="cursor-pointer px-4 py-3 text-sm font-semibold hover:text-sales-ink">
              View detailed breakdown
            </summary>
            <div className="space-y-3 border-t border-line p-4">
              <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-3">
                {[
                  ["Average order value", fmt.moneyExact(data.kpis.avg_order_value_cents)],
                  ["Discounts", fmt.money(data.kpis.discount_cents)],
                  ["Refunds", fmt.money(data.kpis.refund_cents)],
                ].map(([label, value]) => (
                  <div key={label}><dt className="text-ink-soft">{label}</dt><dd className="num font-semibold">{value}</dd></div>
                ))}
              </dl>
              {insight.kind === "high-return" && insight.note && (
                <p className="text-xs leading-5 text-ink-soft">{insight.note}</p>
              )}
              <CategoryTable rows={data.categories} rule={data.rule} baselineRate={data.baselineRate} />
            </div>
          </details>
        </div>
      )}

      <footer className="mt-10 border-t border-line pt-4 text-xs leading-5 text-ink-soft">
        Synthetic demo data from a seeded generator (seed {meta.seed ?? "?"}). Product and brand names are made up.
        Not real TechStore sales. SQL metrics are shown in SAR at 3.75 per US dollar; order counts and return rates are unchanged.
      </footer>
    </main>
  );
}
