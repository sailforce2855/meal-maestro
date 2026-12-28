import { describe, expect, it } from "vitest";
import { getIngredientDisplay } from "@/lib/ingredient-display";

const formatter = {
  pluralizeIngredientName: (name: string) => `${name}-plural`,
  singularizeIngredientName: (name: string) => `${name}-singular`,
};
const tUnits = (key: string) => (key === "tbsp" ? "el" : key);
const display = (amount: number | null, unit: string | null, notes?: string) =>
  getIngredientDisplay(
    { id: "1", name: "tomaat", amount, unit, notes },
    formatter,
    tUnits
  );

describe("getIngredientDisplay", () => {
  it("formats fractions and translates units", () => {
    expect(display(0.5, "tbsp")).toEqual({ amount: "½ el", name: "tomaat", notes: "" });
  });

  it("matches the name to the amount", () => {
    expect(display(1, null).name).toBe("tomaat-singular");
    expect(display(3, null)).toMatchObject({ amount: "3", name: "tomaat-plural" });
  });

  it("keeps custom units as entered", () => {
    expect(display(2, "blaadjes").amount).toBe("2 blaadjes");
  });

  it("supports ingredients without an amount", () => {
    expect(display(null, null, "naar smaak")).toEqual({
      amount: "",
      name: "tomaat",
      notes: "naar smaak",
    });
  });
});
