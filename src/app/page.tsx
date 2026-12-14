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
  const emptyReason = filters.categories.length === 0 ? "no-categories" : data.kpis.completed_orders === 0 ? "no-orders" : null;
  const range =
    filters.startMonth === filters.endMonth
      ? fmt.month(filters.startMonth, "long")
      : `${fmt.month(filters.startMonth)} – ${fmt.month(filters.endMonth)}`;

  return (
    <main className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12 lg:px-8">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">TechStore Sales Analytics</h1>
          <DemoBadge asOf={meta.as_of} />
        </div>
        <p className="max-w-2xl text-base leading-7 text-ink-soft">
          Which product categories sell well but have unusually high return rates?
        </p>
      </header>

      <div className="mt-6">
        <FiltersForm options={options} filters={filters} />
      </div>

      <p className="mt-4 text-sm text-ink-soft" aria-live="polite">
        Showing <span className="font-medium text-ink">{range}</span>
        {" · "}
        {filters.categories.length === options.categories.length
          ? "all categories"
          : `${filters.categories.length} of ${options.categories.length} categories`}
      </p>

      {emptyReason ? (
        <div className="mt-4">
          <EmptyState reason={emptyReason} />
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-4 sm:gap-6">
          <KpiCards kpis={data.kpis} />
          <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <MonthlySales
                rows={data.monthly}
                cutoffNote={
                  meta.as_of && filters.endMonth === options.months[options.months.length - 1]
                    ? { month: filters.endMonth, asOf: shortDate(meta.as_of) }
                    : null
                }
              />
            </div>
            {data.insight.kind !== "empty" && <InsightPanel insight={data.insight} />}
          </div>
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
