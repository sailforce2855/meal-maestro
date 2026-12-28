import { scaleRecipe } from "@/lib/recipe-utils";
import { mergeInto, toShoppingIngredient } from "@/lib/shopping-merge";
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
      const ingredient = toShoppingIngredient<MenuIngredient>({
        id: `${dish.id}-${index}`,
        name,
        amount: raw.amount ?? null,
        unit: raw.unit || null,
        notes: raw.notes?.trim(),
        purchase: raw.purchase,
        dishes: [dish.title],
      });

      const item = mergeInto(combined, ingredient);
      if (!item) combined.push(ingredient);
      else if (!item.dishes.includes(dish.title)) item.dishes.push(dish.title);
    });
  }

  return combined;
}
