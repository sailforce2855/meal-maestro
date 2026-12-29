import { describe, expect, it } from "vitest";
import { formatCost } from "@/lib/format-cost";

describe("formatCost", () => {
  it.each([
    [12.345, "$12.35"],
    [0.0164, "$0.0164"],
    [0.002432, "$0.0024"],
    [0.000811, "$0.000811"],
  ])("writes %s as %s", (cost, expected) => {
    expect(formatCost(cost)).toBe(expected);
  });
});
