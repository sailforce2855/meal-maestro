import {
  areUnitsCompatible,
  mergeAmounts,
  scaleRecipe,
} from "@/lib/recipe-utils";
import type { Recipe, RecipeIngredient } from "@/types/recipe";

export interface MenuIngredient extends RecipeIngredient {
  /** Titles of the dishes that need this ingredient. */
  dishes: string[];
}

function getIngredients(recipe: Recipe): RecipeIngredient[] {
  return recipe.sections?.length
    ? recipe.sections.flatMap((section) => section.ingredients)
    : recipe.ingredients;
}

/** Adds up two amounts, or returns null when they cannot be combined. */
function addAmounts(a: RecipeIngredient, b: RecipeIngredient) {
  if (a.amount === null && b.amount === null) {
    return a.unit === b.unit ? { amount: null, unit: a.unit } : null;
  }
  if (a.amount === null || b.amount === null) return null;
  if (!areUnitsCompatible(a.unit, b.unit)) return null;
  return a.unit === null || b.unit === null
    ? { amount: a.amount + b.amount, unit: null }
    : mergeAmounts(a.amount, a.unit, b.amount, b.unit);
}

/** Everything to buy for the dishes at the given servings, with equal ingredients added up. */
export function combineMenuIngredients(
  dishes: Recipe[],
  servings: number,
): MenuIngredient[] {
  const combined: MenuIngredient[] = [];

  for (const dish of dishes) {
    const scaled = dish.servings > 0 ? scaleRecipe(dish, servings) : dish;

    getIngredients(scaled).forEach((raw, index) => {
      const name = raw.name.trim();
      if (!name) return;
      const ingredient: MenuIngredient = {
        id: `${dish.id}-${index}`,
        name,
        amount: raw.amount ?? null,
        unit: raw.unit || null,
        notes: raw.notes?.trim(),
        dishes: [dish.title],
      };

      for (const item of combined) {
        if (item.name.toLowerCase() !== name.toLowerCase()) continue;
        const total = addAmounts(item, ingredient);
        if (!total) continue;
        item.amount = total.amount;
        item.unit = total.unit;
        item.notes = [...new Set([item.notes, ingredient.notes])]
          .filter(Boolean)
          .join(", ");
        if (!item.dishes.includes(dish.title)) item.dishes.push(dish.title);
        return;
      }
      combined.push(ingredient);
    });
  }

  return combined;
}
