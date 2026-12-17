// The forecast itself: pure functions from a list of income and expense items
// to a month-by-month projection. No React, and months are plain "YYYY-MM" strings.

export type Kind = "income" | "expense";
export type Frequency = "once" | "weekly" | "monthly" | "quarterly" | "yearly";

export interface Item {
  id: string;
  name: string;
  kind: Kind;
  // What is paid or received each time, in cents.
  amountCents: number;
  frequency: Frequency;
  // First month it applies, as "YYYY-MM".
  start: string;
  // Last month it applies, if it stops.
  end?: string;
}

export interface MonthRow {
  month: string;
  income: number;
  expenses: number;
  net: number;
  // Cash in the bank at the end of the month.
  balance: number;
}

export interface Summary {
  endBalance: number;
  lowestBalance: number;
  lowestMonth: string | null;
  // The first month that ends below zero, or null if the cash lasts.
  runsOut: string | null;
  // Full months that end at or above zero before that happens.
  monthsOfRunway: number | null;
  averageNet: number;
}

export const FREQUENCIES: readonly Frequency[] = ["once", "weekly", "monthly", "quarterly", "yearly"];

const toIndex = (month: string): number => {
  const [year, monthNumber] = month.split("-").map(Number);
  return year * 12 + (monthNumber - 1);
};

export function isMonth(text: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(text);
}

export function currentMonth(now: Date): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function addMonths(month: string, count: number): string {
  const index = toIndex(month) + count;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`;
}

// Whole months from one month to another; negative when `to` is earlier.
export function monthsBetween(from: string, to: string): number {
  return toIndex(to) - toIndex(from);
}

// What one item contributes in one month.
export function amountIn(item: Item, month: string): number {
  const offset = monthsBetween(item.start, month);
  if (offset < 0 || (item.end !== undefined && month > item.end)) return 0;
  switch (item.frequency) {
    case "once":
      return offset === 0 ? item.amountCents : 0;
    case "weekly":
      // 52 weeks spread evenly over 12 months.
      return Math.round((item.amountCents * 52) / 12);
    case "monthly":
      return item.amountCents;
    case "quarterly":
      return offset % 3 === 0 ? item.amountCents : 0;
    case "yearly":
      return offset % 12 === 0 ? item.amountCents : 0;
  }
}

// An item's size as a monthly figure, so different frequencies can be compared.
export function monthlyEquivalent(item: Item): number {
  const perYear = { once: 0, weekly: 52, monthly: 12, quarterly: 4, yearly: 1 }[item.frequency];
  return Math.round((item.amountCents * perYear) / 12);
}

export function forecast(items: readonly Item[], openingCents: number, start: string, months: number): MonthRow[] {
  const rows: MonthRow[] = [];
  let balance = openingCents;
  for (let i = 0; i < months; i++) {
    const month = addMonths(start, i);
    let income = 0;
    let expenses = 0;
    for (const item of items) {
      const amount = amountIn(item, month);
      if (item.kind === "income") income += amount;
      else expenses += amount;
    }
    balance += income - expenses;
    rows.push({ month, income, expenses, net: income - expenses, balance });
  }
  return rows;
}

export function summarize(rows: readonly MonthRow[], openingCents: number): Summary {
  let lowestBalance = openingCents;
  let lowestMonth: string | null = null;
  let firstNegative = -1;
  rows.forEach((row, index) => {
    if (row.balance < lowestBalance) {
      lowestBalance = row.balance;
      lowestMonth = row.month;
    }
    if (firstNegative === -1 && row.balance < 0) firstNegative = index;
  });
  const totalNet = rows.reduce((sum, row) => sum + row.net, 0);
  return {
    endBalance: rows.at(-1)?.balance ?? openingCents,
    lowestBalance,
    lowestMonth,
    runsOut: firstNegative === -1 ? null : rows[firstNegative].month,
    monthsOfRunway: firstNegative === -1 ? null : firstNegative,
    averageNet: rows.length === 0 ? 0 : Math.round(totalNet / rows.length),
  };
}
