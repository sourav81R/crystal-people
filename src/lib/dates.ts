const MONTH_PATTERN = /^(?!0000)\d{4}-(0[1-9]|1[0-2])$/;

export function isMonth(value: string | undefined | null): value is string {
  return !!value && MONTH_PATTERN.test(value);
}

/** "2026-12" → "2026-12-01" (the DB stores the first day of the review month). */
export function monthToDate(month: string) {
  return `${month}-01`;
}

/** Current month in India Standard Time, as "YYYY-MM". */
export function currentMonth() {
  const parts = new Intl.DateTimeFormat("en", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit" }).formatToParts(new Date());
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  return `${year}-${month}`;
}

/** Shift a "YYYY-MM" month by `offset` months. */
export function shiftMonth(month: string, offset: number) {
  const [year, m] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, m - 1 + offset, 1));
  return date.toISOString().slice(0, 7);
}

function toUtcDate(date: string) {
  return new Date(`${date.slice(0, 7)}-01T00:00:00Z`);
}

/** "2026-12-01" → "December 2026" */
export function monthLabel(date: string) {
  return new Intl.DateTimeFormat("en", { month: "long", year: "numeric", timeZone: "UTC" }).format(toUtcDate(date));
}

/** "2026-12-01" → "Dec 2026" */
export function shortMonthYear(date: string) {
  return new Intl.DateTimeFormat("en", { month: "short", year: "numeric", timeZone: "UTC" }).format(toUtcDate(date));
}

/** "2026-12-01" → "Dec '26" */
export function shortMonthLabel(date: string) {
  const d = toUtcDate(date);
  return `${new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" }).format(d)} '${String(d.getUTCFullYear()).slice(2)}`;
}

/** Days left in the current IST month, for the "cycle closes in" nudge. */
export function daysLeftInMonth() {
  const parts = new Intl.DateTimeFormat("en", { timeZone: "Asia/Kolkata", year: "numeric", month: "numeric", day: "numeric" }).formatToParts(new Date());
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const lastDay = new Date(Date.UTC(get("year"), get("month"), 0)).getUTCDate();
  return lastDay - get("day");
}
