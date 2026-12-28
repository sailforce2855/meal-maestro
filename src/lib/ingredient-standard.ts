import { pluralizeUnit } from "@/lib/recipe-utils";
import type { RecipeIngredient } from "@/types/recipe";

/** Unit for whole items, such as eggs. */
export const PIECE_UNIT = "st";

const PIECE_WORDS = new Set([
  "st",
  "stuk",
  "stuks",
  "units.stuk",
  "piece",
  "pieces",
]);

/** Units that suit an ingredient better than "st" when only a number is given. */
const DEFAULT_UNITS: [RegExp, string][] = [
  [/^(verse )?(tijm|rozemarijn|munt|dille|peterselie|basilicum|koriander|dragon|salie)$/i, "takje"],
  [/^(blad)?gelatine$/i, "blaadje"],
  [/^laurier$/i, "blaadje"],
  [/^saffraan$/i, "draadje"],
  [/^knoflook$/i, "clove"],
  [/^(bacon|pancetta|ontbijtspek)$/i, "plakje"],
];

/**
 * Products you buy by the piece, with an average weight. On the shopping list
 * they are always counted; in recipes only "ui" and "ei" follow the amount.
 */
const COUNTED_NAMES = [
  { singular: "ui", plural: "uien", gramsPerPiece: 100, inRecipes: true },
  { singular: "ei", plural: "eieren", gramsPerPiece: 50, inRecipes: true },
  { singular: "appel", plural: "appels", gramsPerPiece: 150 },
  { singular: "aubergine", plural: "aubergines", gramsPerPiece: 300 },
  { singular: "avocado", plural: "avocado's", gramsPerPiece: 200 },
  { singular: "banaan", plural: "bananen", gramsPerPiece: 120 },
  { singular: "citroen", plural: "citroenen", gramsPerPiece: 100 },
  { singular: "courgette", plural: "courgettes", gramsPerPiece: 300 },
  { singular: "kiwi", plural: "kiwi's", gramsPerPiece: 75 },
  { singular: "komkommer", plural: "komkommers", gramsPerPiece: 400 },
  { singular: "limoen", plural: "limoenen", gramsPerPiece: 70 },
  { singular: "mango", plural: "mango's", gramsPerPiece: 300 },
  { singular: "paprika", plural: "paprika's", gramsPerPiece: 150 },
  { singular: "peer", plural: "peren", gramsPerPiece: 150 },
  { singular: "sinaasappel", plural: "sinaasappels", gramsPerPiece: 200 },
  { singular: "sjalot", plural: "sjalotten", gramsPerPiece: 30 },
  { singular: "tomaat", plural: "tomaten", gramsPerPiece: 100 },
];

export function isPieceUnit(unit: string | null | undefined): boolean {
  return !unit || PIECE_WORDS.has(unit.trim().toLowerCase());
}

/** Splits "ui (gesnipperd)" into its name and the remark at the end. */
export function splitRemark(name: string): { name: string; remark: string } {
  const match = name.trim().match(/^(.*\S)\s*\(([^()]*)\)$/);
  return match
    ? { name: match[1], remark: match[2].trim() }
    : { name: name.trim(), remark: "" };
}

/** Finds a counted product as the last word of a name: "rode uien". */
export function findCountedName(name: string) {
  const { name: base } = splitRemark(name);
  const [, prefix, word] = base.match(/^(.*\s)?(\S+)$/) ?? [];
  const forms = COUNTED_NAMES.find(({ singular, plural }) =>
    [singular, plural].includes(word?.toLowerCase())
  );
  return forms
    ? { ...forms, prefix: prefix ?? "", rest: name.trim().slice(base.length) }
    : null;
}

/** Name in the singular or plural, or null when it does not depend on the amount. */
export function getCountedName(
  name: string,
  amount: number | null,
  unit: string | null,
  forShopping = false
): string | null {
  const counted = findCountedName(name);
  if (!counted || !(forShopping || counted.inRecipes)) return null;
  if (amount === null) return name;

  const { prefix, rest, singular, plural } = counted;
  if (isPieceUnit(unit)) {
    return prefix + (amount > 1 ? plural : singular) + rest;
  }
  return unit === "g" || unit === "kg" ? prefix + plural + rest : name;
}

/** Starts with a small letter, except for abbreviations such as "AH". */
export function lowercaseFirst(name: string): string {
  return /^\p{Lu}{2}/u.test(name)
    ? name
    : name.charAt(0).toLowerCase() + name.slice(1);
}

function getDefaultUnit(name: string, amount: number): string {
  const { name: base } = splitRemark(name);
  const unit = DEFAULT_UNITS.find(([pattern]) => pattern.test(base))?.[1];
  if (!unit) return PIECE_UNIT;
  return unit === "clove" ? unit : pluralizeUnit(unit, amount)!;
}

/** House style for a stored ingredient: small letter, a unit, and "1 ui" or "2 uien". */
export function standardizeIngredient(
  ingredient: RecipeIngredient
): RecipeIngredient {
  const name = lowercaseFirst(ingredient.name.trim());
  const amount = ingredient.amount ?? null;
  let unit = ingredient.unit?.trim() || null;

  if (unit && isPieceUnit(unit)) unit = PIECE_UNIT;
  if (!unit && amount !== null) unit = getDefaultUnit(name, amount);

  return {
    ...ingredient,
    name: getCountedName(name, amount, unit) ?? name,
    amount,
    unit,
  };
}
