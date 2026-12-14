const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const usdCents = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 });
const integer = new Intl.NumberFormat("en-US");
const compact = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 });

/** Formatting only: every value passed in was already computed in SQL. */
export const fmt = {
  money: (cents: number) => usd.format(cents / 100),
  moneyExact: (cents: number | null) => (cents === null ? "—" : usdCents.format(cents / 100)),
  moneyCompact: (cents: number) => compact.format(cents / 100),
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
