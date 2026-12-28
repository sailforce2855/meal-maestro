import { describe, expect, it } from "vitest";
import { getCountedName, standardizeIngredient } from "../ingredient-standard";

const std = (name: string, amount: number | null, unit: string | null = null) => {
  const result = standardizeIngredient({ id: "1", name, amount, unit });
  return [result.amount, result.unit, result.name];
};

describe("standardizeIngredient", () => {
  it("starts with a small letter, except for abbreviations", () => {
    expect(std("Rode Paprika", 100, "g")).toEqual([100, "g", "rode Paprika"]);
    expect(std("AH kwark", 100, "g")[2]).toBe("AH kwark");
  });

  it("adds a unit when there is only a number", () => {
    expect(std("Citroen", 1)).toEqual([1, "st", "citroen"]);
    expect(std("Citroen", 2, "stuks")[1]).toBe("st");
    expect(std("Tijm", 2)[1]).toBe("takjes");
    expect(std("rozemarijn", 1)[1]).toBe("takje");
    expect(std("Gelatine", 3.5)[1]).toBe("blaadjes");
    expect(std("knoflook", 2)[1]).toBe("clove");
  });

  it("leaves ingredients without a number and existing units alone", () => {
    expect(std("Zout", null)).toEqual([null, null, "zout"]);
    expect(std("verse tijm", 3, "takjes")).toEqual([3, "takjes", "verse tijm"]);
  });
});

describe("getCountedName", () => {
  it("follows the number for onions and eggs", () => {
    expect(getCountedName("Rode uien", 1, "st")).toBe("Rode ui");
    expect(getCountedName("ui (gesnipperd)", 1.5, null)).toBe("uien (gesnipperd)");
    expect(getCountedName("eieren", 0.5, "st")).toBe("ei");
    expect(getCountedName("ei", 4, "st")).toBe("eieren");
    expect(getCountedName("ui", 150, "g")).toBe("uien");
    expect(getCountedName("ui", 2, "tbsp")).toBe("ui");
  });

  it("ignores every other name", () => {
    for (const name of ["bosui", "eiwit", "citroen", "lente uitjes"]) {
      expect(getCountedName(name, 2, "st")).toBeNull();
    }
  });
});
