import type { Recipe, RecipeInput } from "@/types/recipe";

type NutritionSource = Pick<RecipeInput, "title" | "servings" | "ingredients">;

function normalizeIngredients(ingredients: RecipeInput["ingredients"]) {
  return ingredients.map((ingredient) => ({
    name: ingredient.name.trim().toLowerCase(),
    amount: ingredient.amount ?? 0,
    unit: ingredient.unit?.trim().toLowerCase() ?? "",
  }));
}

/** Describes what an estimate is based on; stored along with the estimate. */
export function buildCacheKey(recipe: NutritionSource): string {
  const sortedIngredients = normalizeIngredients(recipe.ingredients).sort(
    (a, b) => a.name.localeCompare(b.name)
  );

  return JSON.stringify({
    title: recipe.title.trim().toLowerCase(),
    servings: recipe.servings,
    ingredients: sortedIngredients,
  });
}

/**
 * Whether servings or ingredients changed since the nutrition was estimated.
 * A new title or another order does not change the numbers.
 */
export function isNutritionOutdated(
  recipe: Pick<Recipe, "servings" | "ingredients" | "nutrition">
): boolean {
  const cacheKey = recipe.nutrition?.meta?.cacheKey;
  if (!cacheKey) return false;

  const comparable = ({ servings, ingredients }: NutritionSource) =>
    JSON.stringify([
      servings,
      normalizeIngredients(ingredients)
        .map(({ name, amount, unit }) => JSON.stringify([name, amount, unit]))
        .sort(),
    ]);
  try {
    const source = JSON.parse(cacheKey) as NutritionSource;
    return comparable(source) !== comparable({ title: "", ...recipe });
  } catch {
    // Not a key this app wrote, so there is nothing to compare with.
    return false;
  }
}
