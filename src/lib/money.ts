// Amounts are integer cents everywhere except the moment they are typed or shown.

// "1,200.50" or "$1200" -> 120050. Null when it is not a plain amount.
export function parseAmount(text: string): number | null {
  const match = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(text.replace(/[$,\s]/g, ""));
  if (!match) return null;
  return Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}

const whole = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const compact = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});

// Whole dollars: a forecast is not accurate to the cent, so it should not look it.
export function formatMoney(cents: number): string {
  return whole.format(Math.round(cents / 100) + 0);
}

// "$12.5K", for chart axes.
export function formatCompact(cents: number): string {
  return compact.format(Math.round(cents / 100) + 0);
}

// "2026-03" -> "Mar 2026", or "Mar 26" when short.
export function formatMonth(month: string, short = false): string {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: short ? "2-digit" : "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, monthNumber - 1, 1)));
}
