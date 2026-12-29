/**
 * The first day of the month as "2026-12-01", in local time. Converting to UTC
 * instead gives the last day of the previous month east of Greenwich.
 */
export function getMonthStart(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${date.getFullYear()}-${month}-01`;
}

/** The month of such a first day, for example "December 2026". */
export function formatMonth(monthStart: string, locale?: string): string {
  const date = new Date(`${monthStart}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? monthStart
    : date.toLocaleDateString(locale, { month: "long", year: "numeric" });
}
