import { describe, expect, it } from "vitest";
import { guessShoppingCategory } from "../shopping-category";
import type { ShoppingListItem } from "../shopping-list-types";
import {
  groupByStore,
  groupShoppingItems,
  reorderVisible,
  type ShoppingSort,
} from "../shopping-sort";
import {
  DEFAULT_STORE_IDS,
  getCategoryStoreId,
  getProductStoreId,
  type StoreSettings,
} from "../shopping-stores";

const settings: StoreSettings = {
  stores: DEFAULT_STORE_IDS.map((id) => ({ id, name: id })),
  category_stores: { fish: "wholesale" },
  product_stores: { ui: "asian", riblappen: "gone" },
};

describe("stores", () => {
  it("uses the store of the category", () => {
    expect(getCategoryStoreId("asian", settings)).toBe("asian");
    expect(getCategoryStoreId("alcohol", settings)).toBe("liquor");
    expect(getCategoryStoreId("fish", settings)).toBe("wholesale");
    expect(getCategoryStoreId("meat", settings)).toBe("supermarket");
  });

  it("prefers the choice for a product, for every form of the name", () => {
    expect(getProductStoreId("Uien (in ringen)", "vegetables", settings)).toBe("asian");
    expect(getProductStoreId("prei", "vegetables", settings)).toBe("supermarket");
  });

  it("falls back when a store is deleted", () => {
    const stores = settings.stores.filter(({ id }) => id !== "liquor");
    expect(getCategoryStoreId("alcohol", { ...settings, stores })).toBe("supermarket");
    expect(getProductStoreId("riblappen", "meat", settings)).toBe("supermarket");
  });
});

describe("groupShoppingItems", () => {
  const placed = ["wijn", "Ui", "appel", "prei"].map((name, index) => {
    const category = guessShoppingCategory(name);
    return {
      item: { id: name, name, sort_order: 10 - index } as ShoppingListItem,
      category,
      storeId: getProductStoreId(name, category, settings),
    };
  });
  const result = (sort: ShoppingSort) =>
    groupShoppingItems(placed, sort, settings.stores).map(({ heading, items }) => [
      heading && ("store" in heading ? heading.store.id : heading.category),
      items.map(({ item }) => item.name).join(),
    ]);

  it("follows the stores, the categories, the alphabet or the own order", () => {
    expect(result("store")).toEqual([
      ["supermarket", "prei,appel"],
      ["asian", "Ui"],
      ["liquor", "wijn"],
    ]);
    expect(result("category")).toEqual([
      ["vegetables", "prei,Ui"],
      ["fruit", "appel"],
      ["alcohol", "wijn"],
    ]);
    expect(result("name")).toEqual([[null, "appel,prei,Ui,wijn"]]);
    expect(result("own")).toEqual([[null, "prei,appel,Ui,wijn"]]);
  });
});

describe("groupByStore", () => {
  it("keeps the chosen order within each store", () => {
    const item = (name: string, sort_order: number, storeId: string) => ({
      item: { id: name, name, sort_order } as ShoppingListItem,
      category: guessShoppingCategory(name),
      storeId,
    });
    const items = [
      item("appel", 2, "supermarket"),
      item("prei", 3, "supermarket"),
      item("melk", 1, "supermarket"),
      item("mirin", 0, "asian"),
    ];
    const names = (sort: ShoppingSort) =>
      groupByStore(items, sort, settings.stores).map((group) =>
        group.items.map((placed) => placed.item.name).join()
      );
    expect(names("store")).toEqual(["prei,appel,melk", "mirin"]);
    expect(names("category")).toEqual(["prei,appel,melk", "mirin"]);
    expect(names("name")).toEqual(["appel,melk,prei", "mirin"]);
    expect(names("own")).toEqual(["melk,appel,prei", "mirin"]);
  });
});

describe("reorderVisible", () => {
  it("leaves hidden items in place", () => {
    expect(reorderVisible(["a", "b", "c", "d"], ["d", "b"])).toEqual(["a", "d", "c", "b"]);
  });
});
