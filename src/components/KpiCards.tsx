import type { Kpis } from "@/lib/queries";
import { fmt } from "@/lib/format";

function Card({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="min-w-0 rounded-md border border-line bg-card p-4 sm:p-5">
      <dt className="text-sm font-medium text-ink-soft">{label}</dt>
      <dd className="num mt-2 text-[clamp(1rem,4.4vw,1.5rem)] font-semibold tracking-tight sm:text-2xl">{value}</dd>
      <dd className="num mt-1 text-xs leading-5 text-ink-soft">{detail}</dd>
    </div>
  );
}

export function KpiCards({ kpis }: { kpis: Kpis }) {
  return (
    <section aria-labelledby="kpi-heading">
      <h2 id="kpi-heading" className="sr-only">Key metrics</h2>
      <dl className="grid grid-cols-2 gap-3 [&>div:first-child]:col-span-2 sm:grid-cols-3 sm:gap-4 sm:[&>div:first-child]:col-span-1">
        <Card
          label="Net sales"
          value={fmt.money(kpis.net_sales_cents)}
          detail="After discounts and refunds"
        />
        <Card
          label="Orders delivered"
          value={fmt.int(kpis.completed_orders)}
          detail="Excludes cancelled and open orders"
        />
        <Card
          label="Units returned"
          value={fmt.percent(kpis.unit_return_rate)}
          detail={`${fmt.int(kpis.returned_units)} of ${fmt.int(kpis.units_sold)} units returned`}
        />
      </dl>
    </section>
  );
}
