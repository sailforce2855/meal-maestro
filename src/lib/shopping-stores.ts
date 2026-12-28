import type { ShoppingCategory } from "@/lib/shopping-category";
import { getProductKey } from "@/lib/shopping-merge";

export interface ShoppingStore {
  id: string;
  name: string;
}

export type CategoryStores = Partial<Record<ShoppingCategory, string>>;

export interface StorePreferences {
  stores: ShoppingStore[];
  /** Categories of which the user changed the usual store. */
  category_stores: CategoryStores;
}

export interface StoreSettings extends StorePreferences {
  /** Stores the user chose for one product, by product key. */
  product_stores: Record<string, string>;
}

/** Always exists: everything without another store is bought here. */
export const MAIN_STORE_ID = "supermarket";

/** The stores to start with; the user can change all but the first. */
export const DEFAULT_STORE_IDS = [
  MAIN_STORE_ID,
  "wholesale",
  "asian",
  "glutenFree",
  "liquor",
] as const;

const DEFAULT_CATEGORY_STORES: CategoryStores = {
  asian: "asian",
  glutenFree: "glutenFree",
  alcohol: "liquor",
};

/** Where this category is usually bought. */
export function getCategoryStoreId(
  category: ShoppingCategory,
  { stores, category_stores }: StorePreferences
): string {
  const id = category_stores[category] ?? DEFAULT_CATEGORY_STORES[category];
  // A deleted store leaves its products to the main store
  return stores.some((store) => store.id === id) ? id! : MAIN_STORE_ID;
}

/** Where this product is bought: the user's own choice or the store of its category. */
export function getProductStoreId(
  name: string,
  category: ShoppingCategory,
  settings: StoreSettings
): string {
  const id = settings.product_stores[getProductKey(name)];
  return settings.stores.some((store) => store.id === id)
    ? id
    : getCategoryStoreId(category, settings);
}
