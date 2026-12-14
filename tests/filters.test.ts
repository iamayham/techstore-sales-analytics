import { describe, expect, it } from "vitest";
import { nextMonthStart, parseFilters, toRangeParams } from "../src/lib/filters";

const options = {
  months: ["2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"],
  categories: [{ slug: "audio", name: "Audio" }, { slug: "wearables", name: "Wearables" }],
};

describe("parseFilters", () => {
  it("defaults to the full range and every category", () => {
    expect(parseFilters({}, options)).toEqual({
      startMonth: "2026-06", endMonth: "2026-11", categories: ["audio", "wearables"],
    });
  });

  it("ignores unknown months and categories", () => {
    const f = parseFilters({ from: "2019-01", to: "drop table", category: ["audio", "nope"] }, options);
    expect(f).toEqual({ startMonth: "2026-06", endMonth: "2026-11", categories: ["audio"] });
  });

  it("swaps a reversed range", () => {
    expect(parseFilters({ from: "2026-10", to: "2026-07" }, options)).toMatchObject({
      startMonth: "2026-07", endMonth: "2026-10",
    });
  });

  it("treats a submitted form with no categories as an empty selection", () => {
    expect(parseFilters({ applied: "1" }, options).categories).toEqual([]);
  });
});

describe("date range params", () => {
  it("builds a half-open range and rolls over the year", () => {
    expect(nextMonthStart("2026-11")).toBe("2026-12-01");
    expect(nextMonthStart("2026-12")).toBe("2027-01-01");
    expect(toRangeParams({ startMonth: "2026-07", endMonth: "2026-09", categories: ["a"] })).toEqual({
      start: "2026-07-01", end: "2026-10-01", categories: '["a"]',
    });
  });
});
