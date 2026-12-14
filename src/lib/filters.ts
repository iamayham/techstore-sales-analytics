export type Filters = {
  /** First month included, 'YYYY-MM'. */
  startMonth: string;
  /** Last month included, 'YYYY-MM'. */
  endMonth: string;
  /** Selected category slugs. An empty list means nothing is selected. */
  categories: string[];
};

export type FilterOptions = {
  months: string[];
  categories: { slug: string; name: string }[];
};

/** Parameters every metric query takes: a half-open date range and a JSON array of slugs. */
export type RangeParams = { start: string; end: string; categories: string };

type SearchParams = Record<string, string | string[] | undefined>;

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function all(value: string | string[] | undefined): string[] {
  if (value === undefined) return [];
  return Array.isArray(value) ? value : [value];
}

/**
 * Turns URL search params into safe filters. Unknown months or categories are ignored,
 * a reversed range is swapped, and with no params the full range and all categories are used.
 * The form always sends `applied=1`, so unticking every category gives an empty selection
 * (and the empty state) rather than silently falling back to "all".
 */
export function parseFilters(params: SearchParams, options: FilterOptions): Filters {
  const months = options.months;
  const fallbackStart = months[0] ?? "";
  const fallbackEnd = months[months.length - 1] ?? "";

  const from = first(params.from);
  const to = first(params.to);
  let startMonth = from && MONTH.test(from) && months.includes(from) ? from : fallbackStart;
  let endMonth = to && MONTH.test(to) && months.includes(to) ? to : fallbackEnd;
  if (startMonth > endMonth) [startMonth, endMonth] = [endMonth, startMonth];

  const validSlugs = options.categories.map((c) => c.slug);
  const submitted = first(params.applied) === "1";
  const requested = all(params.category);
  const categories = submitted || requested.length > 0
    ? validSlugs.filter((slug) => requested.includes(slug))
    : validSlugs;

  return { startMonth, endMonth, categories };
}

/** 'YYYY-MM' -> first day of the following month, 'YYYY-MM-01'. */
export function nextMonthStart(month: string): string {
  const [y, m] = month.split("-").map(Number);
  const year = m === 12 ? y + 1 : y;
  const next = m === 12 ? 1 : m + 1;
  return `${year}-${String(next).padStart(2, "0")}-01`;
}

/** Converts filters into the half-open range [start, end) used by every SQL query. */
export function toRangeParams(filters: Filters): RangeParams {
  return {
    start: `${filters.startMonth}-01`,
    end: nextMonthStart(filters.endMonth),
    categories: JSON.stringify(filters.categories),
  };
}
