import { describe, expect, it } from "vitest";
import { buildCacheKey, isNutritionOutdated } from "@/lib/nutrition-cache-key";
import type { RecipeIngredient, RecipeNutrition } from "@/types/recipe";

const flour: RecipeIngredient = { id: "1", name: "Bloem", amount: 100, unit: "g" };
const salt: RecipeIngredient = { id: "2", name: "Zout", amount: null, unit: null };
const recipe = { title: "Brood", servings: 4, ingredients: [flour, salt] };

const estimated = (cacheKey?: string) =>
  ({ perPortion: {}, meta: { cacheKey } }) as unknown as RecipeNutrition;
const nutrition = estimated(buildCacheKey(recipe));

describe("isNutritionOutdated", () => {
  it("accepts an unchanged recipe, another title and another order", () => {
    expect(isNutritionOutdated({ ...recipe, nutrition })).toBe(false);
    expect(
      isNutritionOutdated({
        servings: 4,
        ingredients: [salt, { ...flour, name: " bloem", notes: "gezeefd" }],
        nutrition,
      })
    ).toBe(false);
  });

  it.each([
    ["servings", { servings: 6 }],
    ["an amount", { ingredients: [{ ...flour, amount: 200 }, salt] }],
    ["a removed ingredient", { ingredients: [flour] }],
    ["no ingredients left", { ingredients: [] }],
  ])("notices a change in %s", (_, change) => {
    expect(isNutritionOutdated({ ...recipe, ...change, nutrition })).toBe(true);
  });

  it("stays silent without nutrition or without a usable key", () => {
    expect(isNutritionOutdated({ ...recipe, nutrition: null })).toBe(false);
    for (const key of [undefined, "abc", "{}"]) {
      expect(
        isNutritionOutdated({ ...recipe, nutrition: estimated(key) })
      ).toBe(false);
    }
  });
});
