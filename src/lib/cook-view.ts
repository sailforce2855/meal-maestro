import { processInstructions } from "@/lib/utils";
import type { Recipe, RecipeIngredient } from "@/types/recipe";

export interface CookSection {
  title: string;
  ingredients: RecipeIngredient[];
  steps: string[];
  /** Text that belongs to the section but is not a step to tick off. */
  remarks: string[];
}

/** The recipe as a list of cards for the cooking view, without empty ones. */
export function buildCookSections(
  recipe: Pick<Recipe, "sections" | "ingredients" | "description" | "notes">,
  labels: { instructions: string; notes: string }
): CookSection[] {
  const source = recipe.sections?.length
    ? recipe.sections
    : [
        {
          title: "",
          ingredients: recipe.ingredients,
          instructions: recipe.description,
        },
      ];

  const sections = source.map(
    ({ title, ingredients, instructions }): CookSection => {
      const { steps, descriptiveText = [] } = processInstructions(
        instructions || ""
      );
      return {
        title: title || labels.instructions,
        ingredients: ingredients ?? [],
        steps,
        remarks: descriptiveText,
      };
    }
  );
  sections.push({
    title: labels.notes,
    ingredients: [],
    steps: [],
    remarks: (recipe.notes ?? "")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean),
  });

  return sections.filter(
    ({ ingredients, steps, remarks }) =>
      ingredients.length + steps.length + remarks.length > 0
  );
}

/** Long enough for a dish that rests, short enough to start fresh next time. */
const PROGRESS_LIFETIME = 12 * 60 * 60 * 1000;

const progressKey = (recipeId: string) => `meal-maestro-cook-${recipeId}`;

interface StoredProgress {
  savedAt: number;
  updatedAt: string | null;
  done: string[];
}

type ProgressRecipe = Pick<Recipe, "id" | "updated_at">;

/** Ticks from an earlier visit; dropped when they are old or the recipe changed. */
export function loadCookProgress(
  recipe: ProgressRecipe,
  now = Date.now()
): Set<string> {
  try {
    const stored = JSON.parse(
      localStorage.getItem(progressKey(recipe.id)) ?? "null"
    ) as StoredProgress | null;
    if (
      stored &&
      Array.isArray(stored.done) &&
      now - stored.savedAt < PROGRESS_LIFETIME &&
      stored.updatedAt === (recipe.updated_at ?? null)
    ) {
      return new Set(stored.done);
    }
  } catch {
    // Unreadable or blocked storage: start without ticks.
  }
  return new Set();
}

export function saveCookProgress(
  recipe: ProgressRecipe,
  done: Set<string>,
  now = Date.now()
): void {
  try {
    if (done.size === 0) {
      localStorage.removeItem(progressKey(recipe.id));
      return;
    }
    const progress: StoredProgress = {
      savedAt: now,
      updatedAt: recipe.updated_at ?? null,
      done: [...done],
    };
    localStorage.setItem(progressKey(recipe.id), JSON.stringify(progress));
  } catch {
    // Storage is full or blocked: the ticks still work until the page closes.
  }
}
