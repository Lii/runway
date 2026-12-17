import { describe, expect, test } from "vitest";
import { addMonths, amountIn, forecast, isMonth, monthlyEquivalent, monthsBetween, summarize, type Item } from "../src/lib/forecast";
import { formatMoney, formatMonth, parseAmount } from "../src/lib/money";

const item = (overrides: Partial<Item>): Item => ({
  id: "1", name: "x", kind: "expense", amountCents: 1000_00, frequency: "monthly", start: "2026-01", ...overrides,
});

describe("months", () => {
  test("add and count across year ends", () => {
    expect(addMonths("2026-11", 3)).toBe("2027-02");
    expect(addMonths("2026-01", -1)).toBe("2025-12");
    expect(monthsBetween("2026-11", "2027-02")).toBe(3);
    expect(monthsBetween("2027-02", "2026-11")).toBe(-3);
  });

  test("isMonth accepts only real months", () => {
    expect(isMonth("2026-12")).toBe(true);
    expect(isMonth("2026-13")).toBe(false);
    expect(isMonth("2026-1")).toBe(false);
  });
});

describe("amountIn", () => {
  test("nothing before the start or after the end", () => {
    const rent = item({ start: "2026-03", end: "2026-05" });
    expect(["2026-02", "2026-03", "2026-05", "2026-06"].map((m) => amountIn(rent, m))).toEqual([0, 1000_00, 1000_00, 0]);
  });

  test("each frequency lands in the right months", () => {
    const months = Array.from({ length: 13 }, (_, i) => addMonths("2026-01", i));
    const hits = (frequency: Item["frequency"]) =>
      months.map((m) => amountIn(item({ frequency }), m)).filter((amount) => amount > 0).length;
    expect(hits("once")).toBe(1);
    expect(hits("monthly")).toBe(13);
    expect(hits("quarterly")).toBe(5);
    expect(hits("yearly")).toBe(2);
  });

  test("weekly amounts are spread as 52 weeks over 12 months", () => {
    expect(amountIn(item({ frequency: "weekly", amountCents: 120_00 }), "2026-01")).toBe(520_00);
    expect(monthlyEquivalent(item({ frequency: "weekly", amountCents: 120_00 }))).toBe(520_00);
    expect(monthlyEquivalent(item({ frequency: "quarterly", amountCents: 900_00 }))).toBe(300_00);
    expect(monthlyEquivalent(item({ frequency: "once" }))).toBe(0);
  });
});

describe("forecast and summary", () => {
  const items = [
    item({ id: "a", kind: "income", amountCents: 3000_00 }),
    item({ id: "b", amountCents: 4000_00 }),
    item({ id: "c", amountCents: 1500_00, frequency: "once", start: "2026-02" }),
  ];

  test("carries the balance month to month", () => {
    const rows = forecast(items, 2500_00, "2026-01", 4);
    expect(rows.map((row) => row.net)).toEqual([-1000_00, -2500_00, -1000_00, -1000_00]);
    expect(rows.map((row) => row.balance)).toEqual([1500_00, -1000_00, -2000_00, -3000_00]);
  });

  test("finds when the money runs out and the low point", () => {
    const summary = summarize(forecast(items, 2500_00, "2026-01", 4), 2500_00);
    expect(summary.runsOut).toBe("2026-02");
    expect(summary.monthsOfRunway).toBe(1);
    expect(summary.lowestBalance).toBe(-3000_00);
    expect(summary.lowestMonth).toBe("2026-04");
    expect(summary.averageNet).toBe(-1375_00);
  });

  test("a business that never dips reports no run-out and today as its low point", () => {
    const summary = summarize(forecast([item({ kind: "income" })], 500_00, "2026-01", 3), 500_00);
    expect(summary.runsOut).toBeNull();
    expect(summary.monthsOfRunway).toBeNull();
    expect(summary.lowestMonth).toBeNull();
    expect(summary.endBalance).toBe(3500_00);
  });

  test("a first month below zero means zero months of runway", () => {
    const summary = summarize(forecast([item({ amountCents: 600_00 })], 500_00, "2026-01", 2), 500_00);
    expect(summary.monthsOfRunway).toBe(0);
  });
});

describe("money", () => {
  test("parseAmount reads what people type", () => {
    expect(parseAmount("1200")).toBe(1200_00);
    expect(parseAmount("$1,200.5")).toBe(1200_50);
    expect(parseAmount(" 85.25 ")).toBe(85_25);
    for (const bad of ["", "abc", "-5", "1.234", "1e3"]) expect(parseAmount(bad)).toBeNull();
  });

  test("formatting", () => {
    expect(formatMoney(1234_56)).toBe("$1,235");
    expect(formatMoney(-50_00)).toBe("-$50");
    expect(formatMoney(-0)).toBe("$0");
    expect(formatMonth("2026-03")).toBe("Mar 2026");
    expect(formatMonth("2026-03", true)).toBe("Mar 26");
  });
});
