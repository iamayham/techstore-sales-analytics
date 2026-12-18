import type { MonthlyRow } from "@/lib/queries";
import { fmt } from "@/lib/format";
import { SalesChart } from "./SalesChart";

/** `cutoffNote` is set when the range ends at the dataset's last month: { month: 'YYYY-MM', asOf: 'Dec 5' }. */
export function MonthlySales({ rows, cutoffNote }: { rows: MonthlyRow[]; cutoffNote: { month: string; asOf: string } | null }) {
  return (
    <section aria-labelledby="monthly-heading" className="rounded-md border border-line bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="monthly-heading" className="text-base font-semibold">Monthly net sales</h2>
        <p className="flex items-center gap-1.5 text-xs text-ink-soft">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-sales" aria-hidden="true" />
          Net sales by order month · SAR
        </p>
      </div>
      <div className="mt-4">
        <SalesChart rows={rows} />
      </div>
      {cutoffNote && (
        <p className="mt-3 text-xs leading-5 text-ink-soft">
          Orders placed later in {fmt.month(cutoffNote.month, "long").split(" ")[0]} had less time to generate returns
          before the {cutoffNote.asOf} cutoff, so its return rate isn&apos;t directly comparable with earlier months.
        </p>
      )}
      <div className="sr-only">
      <table>
        <caption>Monthly net sales, completed orders and unit return rate</caption>
        <thead>
          <tr><th scope="col">Month</th><th scope="col">Net sales</th><th scope="col">Completed orders</th><th scope="col">Unit return rate</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.month}>
              <th scope="row">{fmt.month(r.month, "long")}</th>
              <td>{fmt.money(r.net_sales_cents)}</td>
              <td>{fmt.int(r.completed_orders)}</td>
              <td>{fmt.percent(r.unit_return_rate)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </section>
  );
}
