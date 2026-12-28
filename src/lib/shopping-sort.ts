import {
  SHOPPING_CATEGORIES,
  type ShoppingCategory,
} from "@/lib/shopping-category";
import type { ShoppingListItem } from "@/lib/shopping-list-types";
import type { ShoppingStore } from "@/lib/shopping-stores";

export const SHOPPING_SORTS = ["store", "category", "name", "own"] as const;
export type ShoppingSort = (typeof SHOPPING_SORTS)[number];

/** An item together with where it is found. */
export interface PlacedItem {
  item: ShoppingListItem;
  category: ShoppingCategory;
  storeId: string;
}

export interface ShoppingGroup {
  /** What the heading shows; null for a list without headings. */
  heading: { store: ShoppingStore } | { category: ShoppingCategory } | null;
  items: PlacedItem[];
}

const byName = (a: PlacedItem, b: PlacedItem) =>
  a.item.name.localeCompare(b.item.name, "nl", { sensitivity: "base" });

const byCategory = (a: PlacedItem, b: PlacedItem) =>
  SHOPPING_CATEGORIES.indexOf(a.category) -
    SHOPPING_CATEGORIES.indexOf(b.category) || byName(a, b);

/** The items in the chosen order, divided into stores or categories if asked. */
export function groupShoppingItems(
  items: PlacedItem[],
  sort: ShoppingSort,
  stores: ShoppingStore[]
): ShoppingGroup[] {
  let groups: ShoppingGroup[];
  switch (sort) {
    case "store":
      groups = stores.map((store) => ({
        heading: { store },
        items: items.filter((i) => i.storeId === store.id).sort(byCategory),
      }));
      break;
    case "category":
      groups = SHOPPING_CATEGORIES.map((category) => ({
        heading: { category },
        items: items.filter((i) => i.category === category).sort(byName),
      }));
      break;
    case "name":
      groups = [{ heading: null, items: [...items].sort(byName) }];
      break;
    case "own":
      groups = [
        {
          heading: null,
          items: [...items].sort(
            (a, b) => a.item.sort_order - b.item.sort_order
          ),
        },
      ];
  }
  return groups.filter((group) => group.items.length > 0);
}

/** For paper: every store with its items in the chosen order. */
export function groupByStore(
  items: PlacedItem[],
  sort: ShoppingSort,
  stores: ShoppingStore[]
): ShoppingGroup[] {
  return groupShoppingItems(items, "store", stores).map((group) => ({
    ...group,
    items: groupShoppingItems(
      group.items,
      sort === "store" ? "category" : sort,
      stores
    ).flatMap((inner) => inner.items),
  }));
}

/**
 * Puts the visible ids in their new order without moving the other ones, so
 * dragging within one store leaves the rest of the list alone.
 */
export function reorderVisible(allIds: string[], visibleIds: string[]): string[] {
  const visible = new Set(visibleIds);
  let next = 0;
  return allIds.map((id) => (visible.has(id) ? visibleIds[next++] : id));
}

/** A choice that is remembered on this device. */
function createStoredChoice<T extends string>(
  key: string,
  fallback: T,
  isValid: (value: string) => boolean
) {
  const listeners = new Set<() => void>();
  let current: T | null = null;

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    get(): T {
      if (current !== null) return current;
      let stored: string | null = null;
      try {
        stored = localStorage.getItem(key);
      } catch {
        // Storage can be blocked; the default works too
      }
      current = stored !== null && isValid(stored) ? (stored as T) : fallback;
      return current;
    },
    getServer: (): T => fallback,
    set(value: T) {
      current = value;
      try {
        localStorage.setItem(key, value);
      } catch {
        // Then it lasts until the page is reloaded
      }
      listeners.forEach((listener) => listener());
    },
  };
}

export const shoppingSortStore = createStoredChoice<ShoppingSort>(
  "shopping-list-sort",
  "category",
  (value) => (SHOPPING_SORTS as readonly string[]).includes(value)
);

/** Store to show, or an empty string for all stores. */
export const storeFilterStore = createStoredChoice<string>(
  "shopping-list-store",
  "",
  () => true
);
