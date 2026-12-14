"use client";

import { useState } from "react";
import type { CategoryRow } from "@/lib/queries";
import type { HighReturnRule } from "@/lib/config";
import { fmt } from "@/lib/format";
import { AlertIcon, SortIcon } from "./icons";

type SortKey = "name" | "net_sales_cents" | "units_sold" | "returned_units" | "unit_return_rate";
type Direction = "ascending" | "descending";

type Column = { key: SortKey; label: string; numeric: boolean };

const COLUMNS: Column[] = [
  { key: "name", label: "Category", numeric: false },
  { key: "net_sales_cents", label: "Net sales", numeric: true },
  { key: "units_sold", label: "Units sold", numeric: true },
  { key: "returned_units", label: "Returned units", numeric: true },
  { key: "unit_return_rate", label: "Return rate", numeric: true },
];

const RATE_COLUMN = COLUMNS[COLUMNS.length - 1];

/*
 * Phones (< sm) show Return rate right after Category, so the rate and its High / Low volume
 * label fit on screen without scrolling; Net sales and the unit counts follow and scroll.
 * From sm up the original order is used. Each rate column is rendered twice and the copy that
 * doesn't apply is display:none, which also removes it from the accessibility tree and tab order.
 */
const MOBILE_ONLY = "sm:hidden";
const DESKTOP_ONLY = "hidden sm:table-cell";

type Placement = { column: Column; visibility: string };

const HEADER_CELLS: Placement[] = [
  { column: COLUMNS[0], visibility: "" },
  { column: RATE_COLUMN, visibility: MOBILE_ONLY },
  ...COLUMNS.slice(1, -1).map((column) => ({ column, visibility: "" })),
  { column: RATE_COLUMN, visibility: DESKTOP_ONLY },
];

/** Sorting only reorders rows that SQL already computed; no metric is calculated here. */
function sortRows(rows: CategoryRow[], key: SortKey, dir: Direction): CategoryRow[] {
  const sign = dir === "ascending" ? 1 : -1;
  return [...rows].sort((a, b) => {
    if (key === "name") return sign * a.name.localeCompare(b.name);
    const av = a[key];
    const bv = b[key];
    if (av === null && bv === null) return a.name.localeCompare(b.name);
    if (av === null) return 1; // empty values always last
    if (bv === null) return -1;
    return sign * (av - bv) || a.name.localeCompare(b.name);
  });
}

function RateCell({ row }: { row: CategoryRow }) {
  if (row.is_high_return) {
    return (
      <span className="inline-flex items-center justify-end gap-1.5">
        <span className="num font-semibold text-alert-ink">{fmt.percent(row.unit_return_rate)}</span>
        <span className="inline-flex items-center gap-1 rounded-full bg-alert-wash px-2 py-0.5 text-xs font-semibold text-alert-ink">
          <AlertIcon className="h-3.5 w-3.5 text-alert" />
          High
        </span>
      </span>
    );
  }
  return (
    <span className="inline-flex flex-col items-end">
      <span className="num">{fmt.percent(row.unit_return_rate)}</span>
      {row.below_min_volume === 1 && row.units_sold > 0 && (
        <span className="text-[11px] leading-4 text-ink-soft">Low volume</span>
      )}
    </span>
  );
}

export function CategoryTable({
  rows,
  rule,
  baselineRate,
}: {
  rows: CategoryRow[];
  rule: HighReturnRule;
  baselineRate: number | null;
}) {
  const [sort, setSort] = useState<{ key: SortKey; dir: Direction }>({ key: "net_sales_cents", dir: "descending" });
  const sorted = sortRows(rows, sort.key, sort.dir);
  const flagged = rows.filter((r) => r.is_high_return === 1).length;

  function toggle(key: SortKey) {
    setSort((s) =>
      s.key === key
        ? { key, dir: s.dir === "ascending" ? "descending" : "ascending" }
        : { key, dir: key === "name" ? "ascending" : "descending" },
    );
  }

  return (
    <section aria-labelledby="category-heading" className="rounded-2xl border border-line bg-card">
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-4 pt-4 sm:px-5 sm:pt-5">
        <h2 id="category-heading" className="text-base font-semibold">Categories</h2>
        <p className="text-xs text-ink-soft" aria-live="polite">
          {flagged === 0 ? "No category flagged" : `${flagged} ${flagged === 1 ? "category" : "categories"} flagged high`}
        </p>
      </div>
      <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-labelledby="category-heading">
        <table className="w-full min-w-[34rem] border-collapse text-sm">
          <caption className="sr-only">
            Net sales, units sold, returned units and unit return rate by category. Column headers are buttons that sort the table.
          </caption>
          <thead>
            <tr className="border-y border-line bg-paper/60 text-ink-soft">
              {HEADER_CELLS.map(({ column: col, visibility }) => {
                const active = sort.key === col.key;
                return (
                  <th
                    key={`${col.key}-${visibility}`}
                    scope="col"
                    aria-sort={active ? sort.dir : "none"}
                    className={`px-3 py-2 font-medium first:pl-4 last:pr-4 sm:first:pl-5 sm:last:pr-5 ${col.numeric ? "text-right" : "text-left"} ${col.key === "name" ? "sticky left-0 z-10 bg-[#fcfaf6]" : ""} ${col.key === "returned_units" ? "max-sm:pr-4" : ""} ${visibility}`}
                  >
                    <button
                      type="button"
                      onClick={() => toggle(col.key)}
                      className={`inline-flex min-h-8 items-center gap-1 rounded hover:text-ink ${active ? "text-ink" : ""} ${col.numeric ? "flex-row-reverse" : ""}`}
                    >
                      <SortIcon direction={active ? sort.dir : "none"} />
                      {col.label}
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => (
              <tr key={row.slug} className={`border-b border-line last:border-b-0 ${row.is_high_return ? "bg-alert-wash/40" : ""}`}>
                <th
                  scope="row"
                  className={`sticky left-0 z-10 px-3 py-3 pl-4 text-left font-medium sm:pl-5 ${row.is_high_return ? "bg-[#fffbf0]" : "bg-card"}`}
                >
                  {row.name}
                </th>
                <td className={`px-3 py-3 text-right ${MOBILE_ONLY}`}>
                  <RateCell row={row} />
                </td>
                <td className="num px-3 py-3 text-right">{fmt.money(row.net_sales_cents)}</td>
                <td className="num px-3 py-3 text-right">{fmt.int(row.units_sold)}</td>
                <td className="num px-3 py-3 text-right max-sm:pr-4">{fmt.int(row.returned_units)}</td>
                <td className={`px-3 py-3 pr-4 text-right sm:pr-5 ${DESKTOP_ONLY}`}>
                  <RateCell row={row} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-line px-4 py-3 text-xs leading-5 text-ink-soft sm:px-5">
        <AlertIcon className="mr-1 inline h-3.5 w-3.5 align-[-2px] text-alert" />
        <strong className="font-semibold text-ink">High</strong> means a unit return rate at least {rule.ratio}× the
        store-wide rate for the same dates ({fmt.percent(baselineRate)}), with at least {rule.minUnits} units sold.
        Categories under {rule.minUnits} units are marked low volume and never flagged.
      </p>
    </section>
  );
}
