import type { RecipeIngredient } from "@/types/recipe";
import type { IngredientFormatterService } from "@/utils/ingredient-pluralization";
import { getCountedName } from "@/lib/ingredient-standard";
import { normalizeIngredientUnit } from "@/lib/recipe-utils";
import { getAmountLabel } from "@/lib/unit-label";

export interface IngredientDisplay {
  amount: string;
  /** Includes what to look for in the store. */
  name: string;
  /** How to prepare it. */
  notes: string;
}

/** Localized amount, name and notes of an ingredient, ready to render. */
export function getIngredientDisplay(
  ingredient: RecipeIngredient,
  formatter: Pick<
    IngredientFormatterService,
    "pluralizeIngredientName" | "singularizeIngredientName"
  >,
  tUnits: (key: string) => string
): IngredientDisplay {
  let amount = "";
  let name = ingredient.name;

  if (ingredient.amount !== null && Number.isFinite(ingredient.amount)) {
    const normalized = normalizeIngredientUnit(
      ingredient.amount,
      ingredient.unit
    );
    const finalAmount = normalized?.amount ?? ingredient.amount;
    amount = getAmountLabel(
      finalAmount,
      normalized?.unit ?? ingredient.unit,
      tUnits
    );

    const countedName = getCountedName(
      ingredient.name,
      finalAmount,
      normalized?.unit ?? ingredient.unit
    );
    if (countedName) {
      name = countedName;
    } else if (finalAmount > 1) {
      name = formatter.pluralizeIngredientName(ingredient.name);
    } else if (finalAmount === 1) {
      name = formatter.singularizeIngredientName(ingredient.name);
    }
  } else if (ingredient.unit) {
    amount = getAmountLabel(null, ingredient.unit, tUnits);
  }

  return {
    amount,
    name: [name, ingredient.purchase?.trim()].filter(Boolean).join(" "),
    notes: ingredient.notes ?? "",
  };
}
