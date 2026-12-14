"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { MonthlyRow } from "@/lib/queries";
import { fmt } from "@/lib/format";

type TooltipProps = { active?: boolean; payload?: { payload: MonthlyRow }[] };

function ChartTooltip({ active, payload }: TooltipProps) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-lg border border-line bg-card px-3 py-2 text-xs shadow-sm">
      <p className="font-semibold text-ink">{fmt.month(row.month, "long")}</p>
      <p className="num mt-1 text-ink">
        <span className="mr-1.5 inline-block h-2 w-2 rounded-sm bg-sales align-middle" aria-hidden="true" />
        Net sales {fmt.money(row.net_sales_cents)}
      </p>
      <p className="num text-ink-soft">{fmt.int(row.completed_orders)} completed orders</p>
      <p className="num text-ink-soft">Unit return rate {fmt.percent(row.unit_return_rate)}</p>
    </div>
  );
}

/**
 * Presentation only: rows arrive from the monthly_sales.sql query, already aggregated.
 * Values are passed through as cents and only formatted here.
 */
export function SalesChart({ rows }: { rows: MonthlyRow[] }) {
  return (
    <div className="h-64 w-full sm:h-72" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 4, bottom: 0, left: 0 }} barCategoryGap="28%">
          <CartesianGrid vertical={false} stroke="#ece6db" />
          <XAxis
            dataKey="month"
            tickFormatter={(m: string) => fmt.month(m).split(" ")[0]}
            tickLine={false}
            axisLine={{ stroke: "#d9d1c3" }}
            tick={{ fill: "#4a5875", fontSize: 12 }}
          />
          <YAxis
            tickFormatter={(c: number) => fmt.moneyCompact(c)}
            tickLine={false}
            axisLine={false}
            width={56}
            tick={{ fill: "#4a5875", fontSize: 12 }}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: "#0d9488", fillOpacity: 0.08 }} />
          <Bar dataKey="net_sales_cents" name="Net sales" fill="#0d9488" radius={[4, 4, 0, 0]} maxBarSize={56} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
