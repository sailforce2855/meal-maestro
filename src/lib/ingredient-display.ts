import type { RecipeIngredient } from "@/types/recipe";
import type { IngredientFormatterService } from "@/utils/ingredient-pluralization";
import {
  formatFraction,
  normalizeIngredientUnit,
  pluralizeUnit,
} from "@/lib/recipe-utils";

const TRANSLATED_UNITS = [
  "g",
  "kg",
  "ml",
  "l",
  "tbsp",
  "tsp",
  "clove",
  "cloves",
];

export interface IngredientDisplay {
  amount: string;
  name: string;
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
    const unit = pluralizeUnit(
      normalized?.unit ?? ingredient.unit,
      finalAmount
    );

    amount = formatFraction(finalAmount);
    if (unit) {
      const label = TRANSLATED_UNITS.includes(unit)
        ? tUnits(unit) || unit
        : unit;
      amount += ` ${label}`;
    }

    if (finalAmount > 1) {
      name = formatter.pluralizeIngredientName(ingredient.name);
    } else if (finalAmount === 1) {
      name = formatter.singularizeIngredientName(ingredient.name);
    }
  } else if (ingredient.unit) {
    amount = tUnits(ingredient.unit) || ingredient.unit;
  }

  return { amount, name, notes: ingredient.notes ?? "" };
}
