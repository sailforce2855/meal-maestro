import { formatFraction, pluralizeUnit } from "@/lib/recipe-utils";

/** Stored unit codes (and their plurals) that have a label in the "units" messages. */
const TRANSLATED_UNITS = new Set([
  "g",
  "kg",
  "ml",
  "l",
  "tbsp",
  "tsp",
  "clove",
  "cloves",
  "cup",
  "cups",
  "fl oz",
  "oz",
  "lb",
  "lbs",
  "st",
]);

/** Unit in the user's language; custom units stay as entered. */
export function getUnitLabel(
  unit: string,
  tUnits: (key: string) => string
): string {
  return TRANSLATED_UNITS.has(unit) ? tUnits(unit) || unit : unit;
}

/** Amount with its localized unit, such as "2 teentjes". */
export function getAmountLabel(
  amount: number | null,
  unit: string | null,
  tUnits: (key: string) => string
): string {
  if (amount === null || !Number.isFinite(amount)) {
    return unit ? getUnitLabel(unit, tUnits) : "";
  }
  const finalUnit = pluralizeUnit(unit, amount);
  return finalUnit
    ? `${formatFraction(amount)} ${getUnitLabel(finalUnit, tUnits)}`
    : formatFraction(amount);
}
