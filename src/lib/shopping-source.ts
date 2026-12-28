import type { Recipe, RecipeIngredient } from "@/types/recipe";

/** One reason why a product is on the shopping list. */
export interface ShoppingSource {
  /** Title of the recipe; empty for an amount of which the origin is unknown. */
  recipe: string;
  /** Title of the section; empty for a recipe without sections. */
  section: string;
  amount: number | null;
  unit: string | null;
}

export type SourcedIngredient = RecipeIngredient & { sources: ShoppingSource[] };

/** All ingredients of a recipe, each knowing the section it is needed for. */
export function getSourcedIngredients(
  recipe: Pick<Recipe, "title" | "sections" | "ingredients">
): SourcedIngredient[] {
  const parts = recipe.sections?.length
    ? recipe.sections
    : [{ title: "", ingredients: recipe.ingredients }];
  return parts.flatMap(({ title, ingredients }) =>
    ingredients.map((ingredient) => ({
      ...ingredient,
      sources: [
        {
          recipe: recipe.title,
          section: title.trim(),
          amount: ingredient.amount ?? null,
          unit: ingredient.unit || null,
        },
      ],
    }))
  );
}

interface WithSources {
  amount: number | null;
  unit: string | null;
  sources?: ShoppingSource[] | null;
}

/** An amount that was added without a recipe still counts in the total. */
function getSources({ amount, unit, sources }: WithSources): ShoppingSource[] {
  return sources ?? [{ recipe: "", section: "", amount, unit }];
}

/** The sources of two items that are added up; call it before changing the amount. */
export function joinSources(
  first: WithSources,
  second: WithSources
): ShoppingSource[] | null {
  if (!first.sources && !second.sources) return null;

  const joined = getSources(first).map((source) => ({ ...source }));
  for (const source of getSources(second)) {
    const same = joined.find(
      ({ recipe, section, unit, amount }) =>
        recipe === source.recipe &&
        section === source.section &&
        unit === source.unit &&
        (amount === null) === (source.amount === null)
    );
    if (!same) joined.push({ ...source });
    else if (source.amount !== null) same.amount! += source.amount;
  }
  return joined;
}
