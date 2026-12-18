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
      <dl className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Card
          label="Net sales"
          value={fmt.money(kpis.net_sales_cents)}
          detail={`After ${fmt.money(kpis.discount_cents)} discounts and ${fmt.money(kpis.refund_cents)} refunds`}
        />
        <Card
          label="Completed orders"
          value={fmt.int(kpis.completed_orders)}
          detail="Delivered; cancelled and in-progress excluded"
        />
        <Card
          label="Average order value"
          value={fmt.moneyExact(kpis.avg_order_value_cents)}
          detail="Net sales ÷ completed orders"
        />
        <Card
          label="Unit return rate"
          value={fmt.percent(kpis.unit_return_rate)}
          detail={`${fmt.int(kpis.returned_units)} of ${fmt.int(kpis.units_sold)} units returned`}
        />
      </dl>
    </section>
  );
}
