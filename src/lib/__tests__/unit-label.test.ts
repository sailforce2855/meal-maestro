import { describe, expect, it } from "vitest";
import nl from "@/messages/main-nl.json";
import { areUnitsCompatible, mergeAmounts } from "@/lib/recipe-utils";
import { getAmountLabel } from "@/lib/unit-label";

const units: Record<string, string> = nl.units;
const tUnits = (key: string) => units[key] ?? `units.${key}`;
const label = (amount: number | null, unit: string | null) =>
  getAmountLabel(amount, unit, tUnits);

describe("getAmountLabel", () => {
  it("shows units in Dutch, singular or plural", () => {
    expect(label(1, "clove")).toBe("1 teentje");
    expect(label(1, "cloves")).toBe("1 teentje");
    expect(label(0.5, "clove")).toBe("½ teentje");
    expect(label(2, "clove")).toBe("2 teentjes");
    expect(label(2, "tbsp")).toBe("2 el");
    expect(label(1.5, "tsp")).toBe("1 ½ tl");
  });

  it("has a Dutch label for every unit", () => {
    for (const unit of ["cup", "fl oz", "oz", "lb"]) {
      for (const amount of [1, 2]) {
        expect(label(amount, unit)).not.toMatch(/units\.|cup|\boz\b|lb/);
      }
    }
  });

  it("keeps custom units and handles missing parts", () => {
    expect(label(2, "takjes")).toBe("2 takjes");
    expect(label(null, "takjes")).toBe("takjes");
    expect(label(3, null)).toBe("3");
    expect(label(null, null)).toBe("");
  });
});

describe("cloves on the shopping list", () => {
  it("adds up singular and plural", () => {
    expect(areUnitsCompatible("clove", "cloves")).toBe(true);
    expect(mergeAmounts(1, "clove", 2, "cloves")).toEqual({
      amount: 3,
      unit: "clove",
    });
  });
});
