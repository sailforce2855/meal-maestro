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
  notes?: string | null;
}

/** Equal for names that are the same product: "Uien (in ringen)" and "ui". */
function getProductKey(name: string): string {
  const counted = findCountedName(name);
  const base = counted
    ? counted.prefix + counted.singular
    : splitRemark(name).name;
  return base.toLowerCase().replace(/\s+/g, " ").trim();
}

/** Remarks do not matter for shopping, so they move from the name to the notes. */
export function toShoppingIngredient<T extends ShoppingIngredient>(item: T): T {
  const { name, remark } = splitRemark(item.name);
  return { ...item, name, notes: joinNotes(remark, item.notes) };
}

function joinNotes(...notes: (string | null | undefined)[]): string {
  return [...new Set(notes.map((note) => note?.trim()))]
    .filter(Boolean)
    .join(", ");
}

/** Pieces in a weight of onions or eggs, or null when it is not a weight. */
function toPieces({ name, amount, unit }: ShoppingIngredient): number | null {
  if (amount === null) return null;
  if (isPieceUnit(unit)) return amount;
  const grams = unit === "g" ? amount : unit === "kg" ? amount * 1000 : null;
  const gramsPerPiece = findCountedName(name)?.gramsPerPiece;
  return grams === null || !gramsPerPiece ? null : grams / gramsPerPiece;
}

function addAmounts(a: ShoppingIngredient, b: ShoppingIngredient) {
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
  if (!isPieceUnit(unitA) && !isPieceUnit(unitB)) return null;

  const piecesA = toPieces(a);
  const piecesB = toPieces(b);
  return piecesA === null || piecesB === null
    ? null
    : { amount: piecesA + piecesB, unit: unitA || unitB ? PIECE_UNIT : null };
}

/** The item that `extra` can be added to, with the new total, or null. */
export function findMerge<T extends ShoppingIngredient>(
  items: T[],
  extra: ShoppingIngredient
): { item: T; amount: number | null; unit: string | null } | null {
  const key = getProductKey(extra.name);
  for (const item of items) {
    if (getProductKey(item.name) !== key) continue;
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
  const { amount, unit } =
    item.amount === null
      ? { amount: null, unit: item.unit }
      : roundUpForShopping(item.amount, item.unit);
  return {
    amount: getAmountLabel(amount, unit, tUnits),
    name: getCountedName(item.name, amount, unit) ?? item.name,
    notes: item.notes ?? "",
  };
}
