import { scaleRecipe } from "@/lib/recipe-utils";
import { mergeInto, toShoppingIngredient } from "@/lib/shopping-merge";
import {
  getSourcedIngredients,
  type SourcedIngredient,
} from "@/lib/shopping-source";
import type { Recipe } from "@/types/recipe";

export interface MenuIngredient extends SourcedIngredient {
  /** Titles of the dishes that need this ingredient. */
  dishes: string[];
}

/** Everything to buy for the dishes at the given servings, with equal ingredients added up. */
export function combineMenuIngredients(
  dishes: Recipe[],
  servings: number,
): MenuIngredient[] {
  const combined: MenuIngredient[] = [];

  for (const dish of dishes) {
    const scaled = dish.servings > 0 ? scaleRecipe(dish, servings) : dish;

    getSourcedIngredients(scaled).forEach((raw, index) => {
      const name = raw.name.trim();
      if (!name) return;
      const ingredient = toShoppingIngredient<MenuIngredient>({
        id: `${dish.id}-${index}`,
        name,
        amount: raw.amount ?? null,
        unit: raw.unit || null,
        purchase: raw.purchase,
        sources: raw.sources,
        dishes: [dish.title],
      });

      const item = mergeInto(combined, ingredient);
      if (!item) combined.push(ingredient);
      else if (!item.dishes.includes(dish.title)) item.dishes.push(dish.title);
    });
  }

  return combined;
}
