import {
  getShoppingCategory,
  SHOPPING_CATEGORIES,
  type CategoryChoices,
  type ShoppingCategory,
} from "@/lib/shopping-category";
import type { ShoppingListItem } from "@/lib/shopping-list-types";

export const SHOPPING_SORTS = ["category", "name", "own"] as const;
export type ShoppingSort = (typeof SHOPPING_SORTS)[number];

export interface ShoppingGroup {
  /** Null when the list is not divided into categories. */
  category: ShoppingCategory | null;
  items: ShoppingListItem[];
}

const byName = (a: ShoppingListItem, b: ShoppingListItem) =>
  a.name.localeCompare(b.name, "nl", { sensitivity: "base" });

/** The items in the chosen order, divided into the categories of the shop if asked. */
export function groupShoppingItems(
  items: ShoppingListItem[],
  sort: ShoppingSort,
  choices?: CategoryChoices,
): ShoppingGroup[] {
  if (sort === "own") {
    const sorted = [...items].sort((a, b) => a.sort_order - b.sort_order);
    return [{ category: null, items: sorted }];
  }
  const sorted = [...items].sort(byName);
  if (sort === "name") return [{ category: null, items: sorted }];

  return SHOPPING_CATEGORIES.map((category) => ({
    category,
    items: sorted.filter(
      (item) => getShoppingCategory(item, choices) === category,
    ),
  })).filter((group) => group.items.length > 0);
}

// The chosen order is remembered on this device
const STORAGE_KEY = "shopping-list-sort";
const listeners = new Set<() => void>();
let current: ShoppingSort | null = null;

export const shoppingSortStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  get(): ShoppingSort {
    if (current) return current;
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(STORAGE_KEY);
    } catch {
      // Storage can be blocked; the default works too
    }
    current = SHOPPING_SORTS.find((sort) => sort === stored) ?? "category";
    return current;
  },
  getServer: (): ShoppingSort => "category",
  set(sort: ShoppingSort) {
    current = sort;
    try {
      localStorage.setItem(STORAGE_KEY, sort);
    } catch {
      // Then it lasts until the page is reloaded
    }
    listeners.forEach((listener) => listener());
  },
};
