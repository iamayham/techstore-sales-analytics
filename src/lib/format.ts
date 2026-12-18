// SQLite stores the original synthetic amounts in US cents. Reporting uses Saudi riyals.
const SAR_PER_USD = 3.75;
const riyals = (cents: number) => cents * SAR_PER_USD / 100;
const sar = new Intl.NumberFormat("en-US", { style: "currency", currency: "SAR", currencyDisplay: "code", maximumFractionDigits: 0 });
const sarExact = new Intl.NumberFormat("en-US", { style: "currency", currency: "SAR", currencyDisplay: "code", minimumFractionDigits: 2 });
const integer = new Intl.NumberFormat("en-US");
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

/** Formatting only: every value passed in was already computed in SQL. */
export const fmt = {
  money: (cents: number) => sar.format(riyals(cents)),
  moneyExact: (cents: number | null) => (cents === null ? "—" : sarExact.format(riyals(cents))),
  moneyCompact: (cents: number) => compact.format(riyals(cents)),
  int: (n: number) => integer.format(n),
  percent: (rate: number | null, digits = 1) => (rate === null ? "—" : `${(rate * 100).toFixed(digits)}%`),
  ratio: (r: number | null) => (r === null ? "—" : `${r.toFixed(1)}×`),
  month: (ym: string, style: "short" | "long" = "short") => {
    const [y, m] = ym.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-US", {
      month: style,
      year: "numeric",
      timeZone: "UTC",
    });
  },
};
