# TechStore Sales Analytics

> **Synthetic demo data.** Every number here comes from a seeded generator, not from a real store.
> Product and brand names are made up.

A one-page dashboard that answers one business question:

**Which product categories sell well but have unusually high return rates?**

**Main finding (synthetic data):** Wearables ranked third by net sales, but its unit return rate
was 16.0%, or 2.5× the store-wide rate of 6.4%.

It is a portfolio project inspired by my [TechStore](https://github.com/iamayham/TechStore)
e-commerce app. TechStore's Prisma schema (categories, products, orders, order items) was the
starting point. This project does not import or change TechStore. It adds what TechStore doesn't
model: line discounts and partial returns.

## Dashboard preview

![TechStore Sales Analytics dashboard with date filters, three key metrics in SAR, and a highlighted return-rate finding](https://ayhamdev.com/Assets/images/techstore-sales-analytics-simple.webp)

The dashboard in the screenshot runs on synthetic data. It is not hosted as a live demo; use the local setup below to try the filters and detailed breakdown.

## Stack

- Next.js 16 (App Router, server components) + TypeScript
- Tailwind CSS 4
- Recharts (presentation only)
- SQLite via `better-sqlite3`, with versioned SQL migrations and SQL query files
- Vitest for tests

## Run it

Use Node.js 22 LTS. The demo runs locally with SQLite and does not need any credentials or a hosted database.

```bash
npm ci
npm run db:seed      # builds data/techstore-demo.db from scratch (same data every run)
npm run dev          # http://localhost:3000
```

Other commands:

```bash
npm test             # 25 tests: metrics, edge cases, filters, seed
npm run lint
npm run typecheck
npm run build && npm start
npm run findings     # prints the numbers quoted in "Findings" below
```

`DATABASE_PATH` can point at another SQLite file (default `data/techstore-demo.db`).

## How it works

```
db/migrations/   001_create_tables.sql, 002_indexes_and_guards.sql, 003_item_facts_view.sql
db/queries/      kpis.sql, monthly_sales.sql, category_breakdown.sql, top_returned_product.sql, ...
src/lib/         migrate.ts, seed.ts, queries.ts, filters.ts, insight.ts
src/app/page.tsx the dashboard (server component)
tests/           Vitest suites on an in-memory SQLite database
```

1. Filters live in the URL (`?from=2026-09&to=2026-11&category=wearables`), so every view can be
   shared and the page works without client-side state.
2. The server component validates the filters, then runs the SQL files with bound parameters.
   The category list is passed as a JSON array and expanded with SQLite's `json_each`.
3. Every metric, rate, rank and the "unusually high" flag is computed in SQL. TypeScript only
   formats numbers and assembles the sentence in "What stands out". The chart and table receive
   finished rows; the browser sorts the table but calculates nothing.

### Data model

| Table | Notes |
|---|---|
| `categories`, `products` | 7 categories, 27 fictional products. Prices in integer cents. |
| `orders` | `status` is PENDING, PROCESSING, SHIPPED, DELIVERED or CANCELLED (as in TechStore). |
| `order_items` | `quantity`, `unit_price_cents`, `discount_cents` (a discount on the line). |
| `returns` | One row per return event, with `quantity` and `refund_cents`. A line can be returned in part or over several events. |

Triggers stop a return from exceeding the units on its line and stop returns on orders that
weren't delivered. The `item_facts` view sums returns per line *before* joining, so a line with
two return events is never counted twice.

### Synthetic data

`npm run db:seed` generates Jun 1 – Nov 30, 2026 with a fixed seed (`20260601`) and a small
deterministic random number generator: 2,489 orders (104 cancelled, 53 still in progress),
3,641 order lines, and 262 returned units across 258 return events (56 of them partial returns).
The data is "as of" Dec 5, 2026: late-November orders can still be in progress, and returns
dated after Dec 5 are not included. The seed prints a checksum, and a test checks that two runs
give identical data.

## Metric definitions

The dashboard and CLI display Saudi riyals at a fixed rate of SAR 3.75 per USD. SQLite retains the original seeded USD cents, so return rates, order counts, and category rankings are unchanged. Dollar amounts in the findings below refer to the original dataset.

All metrics use the same **cohort**: order lines on **delivered** orders placed in the selected
months, in the selected categories.

| Metric | Definition |
|---|---|
| Completed orders | Distinct orders with status `DELIVERED`. Cancelled orders are excluded. Pending, processing and shipped orders are also excluded because they aren't final and can't be returned yet. With a category filter, an order counts if it has at least one line in those categories. |
| Gross sales | Σ quantity × unit price |
| Net sales | Gross sales − line discounts − refunds on those lines |
| Average order value | Net sales ÷ completed orders. Shown as "—" when there are no orders. |
| Units sold | Σ quantity on cohort lines (before returns) |
| Returned units | Σ returned quantity on those same lines |
| Unit return rate | Returned units ÷ units sold, for the same cohort of orders. Shown as "—" when no units were sold. |

Returns are attached to the month the **order** was placed, not the month of the return, so the
rate always compares returns with the sales they came from.

### "Unusually high" return rate

A category is flagged **High** (amber, with an icon and the word "High") when both are true:

1. Its unit return rate is **at least 1.5×** the **store-wide** unit return rate for the same
   months. The store-wide rate uses all categories, so it doesn't move when you tick categories.
2. It sold **at least 50 units** in the selected months.

The 50-unit minimum stops tiny categories from dominating: one return out of four units would
otherwise look like a 25% problem. Categories under the minimum are labelled "Low volume" and
never flagged. The comparison is done on whole numbers
(`returned × store_units ≥ 1.5 × store_returned × units`), so a category exactly on the line
isn't missed because of floating point rounding. Both values are in `src/lib/config.ts`.

"What stands out" takes the flagged category with the highest net sales, states its sales rank
and its rate against the store-wide rate, and points to the product with the most returned units
in it. It describes where returns are high, not why.

## Findings

From `npm run findings` on the seeded data (Jun – Nov 2026, all categories). These describe
synthetic data and show what the dashboard surfaces.

1. **Wearables sells well but has the highest flagged return rate.** It is #3 of 7 categories
   by net sales ($210,695) and sold 818 units, but 16.0% of them were returned (131 units). That
   is 2.5× the store-wide rate of 6.4%. One product, Pulse Fit Band 2, accounts for 50% of
   Wearables returned units.
2. **The minimum volume rule matters.** Smart Home has the highest raw rate (25.0%), but on only
   20 units (5 returns). It is shown as low volume instead of being flagged. Accessories is the
   opposite case: the most units sold (1,344) with the lowest rate (2.1%).
3. **November had the lowest observed return rate (4.3%).** Orders placed later in the month
   had less time to generate returns before the Dec 5 cutoff, so the rate isn't directly
   comparable with earlier months.

## Tests

`npm test` runs 25 tests on an in-memory SQLite database built from the same migrations:

- **Partial returns:** 3 units, $30 discount, 1 unit returned → net sales $180, rate 33.3%
- **Several return events on one line:** sales are not double counted
- **Cancelled and in-progress orders** are excluded from every metric
- **Empty filters:** no categories selected → zeros and nulls, no errors
- **Zero denominators:** no units sold, no orders in range, a store with zero returns
- **Threshold:** exactly 1.5× is flagged, just under isn't, and a tiny category is never flagged
- **Date edges:** Jul 31 23:59:59 is in July, Aug 1 00:00:00 isn't
- **Filter parsing:** unknown months or categories are ignored, a reversed range is swapped
- **Seed:** same seed gives the same checksum; refunds never exceed what was paid

## Accessibility and layout

- Native form controls with labels: month selects and category checkboxes (styled as chips),
  all reachable and usable by keyboard, with visible focus rings.
- Sortable column headers are buttons, and each header has `aria-sort`.
- High return rates use text ("High") and an icon as well as amber.
- The chart has a hidden data table for screen readers.
- An empty state appears when no category is selected or no orders match.
- Two metric cards per row on phones and four on desktop; the table scrolls sideways on narrow
  screens, with the category column kept in view.

## Not included

No storefront, sign-in or deployment. It runs locally on demo data only.
