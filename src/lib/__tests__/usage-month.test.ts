import { expect, it } from "vitest";
import { formatMonth, getMonthStart } from "@/lib/usage-month";

it("keeps the first and last moment of a month in that month", () => {
  expect(getMonthStart(new Date(2026, 11, 1))).toBe("2026-12-01");
  expect(getMonthStart(new Date(2026, 11, 31, 23, 59))).toBe("2026-12-01");
  expect(getMonthStart(new Date(2027, 0, 1))).toBe("2027-01-01");
});

it("names the month", () => {
  expect(formatMonth("2026-12-01", "en-US")).toBe("December 2026");
  expect(formatMonth("onbekend")).toBe("onbekend");
});
