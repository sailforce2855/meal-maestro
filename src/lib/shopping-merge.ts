import {
  findCountedName,
  getCountedName,
  isPieceUnit,
  PIECE_UNIT,
  splitRemark,
} from "@/lib/ingredient-standard";
import {
  areUnitsCompatible,
  mergeAmounts,
  pluralizeUnit,
} from "@/lib/recipe-utils";
import { getAmountLabel } from "@/lib/unit-label";

export interface ShoppingIngredient {
  name: string;
  amount: number | null;
  unit: string | null;
  /** On the list: what to look for in the store. */
  notes?: string | null;
  /** The same for an ingredient of a recipe; missing in recipes from before that field. */
  purchase?: string;
}

/** Equal for names that are the same product: "Uien (in ringen)" and "ui". */
export function getProductKey(name: string): string {
  const counted = findCountedName(name);
  const base = counted
    ? counted.prefix + counted.singular
    : splitRemark(name).name;
  return base.toLowerCase().replace(/\s+/g, " ").trim();
}

/**
 * What to buy instead of how to prepare it: only the remark for the store stays,
 * and the weight of products sold by the piece becomes a count. In recipes from
 * before that remark had its own field, every remark stays, so none gets lost.
 */
export function toShoppingIngredient<T extends ShoppingIngredient>(item: T): T {
  const { name, remark } = splitRemark(item.name);
  return {
    ...item,
    ...weightToPieces(item),
    name,
    notes: item.purchase?.trim() ?? joinNotes(remark, item.notes),
  };
}

/** "bloem" and "bloem, glutenvrij" are different purchases. */
function isSamePurchase(a: ShoppingIngredient, b: ShoppingIngredient) {
  if (a.purchase === undefined || b.purchase === undefined) return true;
  return a.purchase.trim().toLowerCase() === b.purchase.trim().toLowerCase();
}

function joinNotes(...notes: (string | null | undefined)[]): string {
  return [...new Set(notes.map((note) => note?.trim()))]
    .filter(Boolean)
    .join(", ");
}

/** "225 g uien" becomes 2.25 pieces; anything else keeps its amount and unit. */
function weightToPieces({ name, amount, unit }: ShoppingIngredient) {
  const gramsPerPiece = findCountedName(name)?.gramsPerPiece;
  if (amount === null || !gramsPerPiece || (unit !== "g" && unit !== "kg")) {
    return { amount, unit };
  }
  const grams = unit === "kg" ? amount * 1000 : amount;
  return { amount: grams / gramsPerPiece, unit: PIECE_UNIT };
}

function addAmounts(first: ShoppingIngredient, second: ShoppingIngredient) {
  const a = weightToPieces(first);
  const b = weightToPieces(second);
  // One spelling for "clove" and "cloves"
  const unitA = pluralizeUnit(a.unit, 1);
  const unitB = pluralizeUnit(b.unit, 1);

  if (a.amount === null && b.amount === null) {
    return unitA === unitB ? { amount: null, unit: a.unit } : null;
  }
  if (a.amount === null || b.amount === null) return null;
  if (unitA && unitB && areUnitsCompatible(unitA, unitB)) {
    return mergeAmounts(a.amount, unitA, b.amount, unitB);
  }
  if (!isPieceUnit(unitA) || !isPieceUnit(unitB)) return null;
  return {
    amount: a.amount + b.amount,
    unit: unitA || unitB ? PIECE_UNIT : null,
  };
}

/** The item that `extra` can be added to, with the new total, or null. */
export function findMerge<T extends ShoppingIngredient>(
  items: T[],
  extra: ShoppingIngredient
): { item: T; amount: number | null; unit: string | null } | null {
  const key = getProductKey(extra.name);
  for (const item of items) {
    if (getProductKey(item.name) !== key) continue;
    if (!isSamePurchase(item, extra)) continue;
    const total = addAmounts(item, extra);
    if (total) return { item, ...total };
  }
  return null;
}

/** Adds `extra` to an equal item in the list; returns that item, or null if there is none. */
export function mergeInto<T extends ShoppingIngredient>(
  items: T[],
  extra: ShoppingIngredient
): T | null {
  const merge = findMerge(items, extra);
  if (!merge) return null;
  const { item, amount, unit } = merge;
  item.amount = amount;
  item.unit = unit;
  item.notes = joinNotes(item.notes, extra.notes);
  return item;
}

/** Rounds up to whole numbers; 1.2 kg becomes 1200 g instead of 2 kg. */
export function roundUpForShopping(amount: number, unit: string | null) {
  const smaller = unit === "kg" ? "g" : unit === "l" ? "ml" : null;
  // Stored amounts have three decimals, so ignore the tiny rest of a sum
  const isWhole = Math.abs(amount - Math.round(amount)) < 0.005;
  if (smaller && !isWhole) {
    return { amount: Math.ceil(amount * 1000 - 0.005), unit: smaller };
  }
  return { amount: Math.max(1, Math.ceil(amount - 0.005)), unit };
}

/** How an item reads on a shopping list; the exact amount stays stored. */
export function getShoppingDisplay(
  item: ShoppingIngredient,
  tUnits: (key: string) => string
) {
  // Also converts items that were added as a weight before
  const exact = weightToPieces(item);
  const { amount, unit } =
    exact.amount === null
      ? exact
      : roundUpForShopping(exact.amount, exact.unit);
  return {
    amount: getAmountLabel(amount, unit, tUnits),
    name: getCountedName(item.name, amount, unit, true) ?? item.name,
    notes: item.notes ?? "",
  };
}
