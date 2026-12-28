import { describe, expect, it } from "vitest";
import nl from "@/messages/main-nl.json";
import {
  getShoppingCategory,
  guessShoppingCategory,
  SHOPPING_CATEGORIES,
} from "../shopping-category";
import { groupShoppingItems } from "../shopping-sort";
import type { ShoppingListItem } from "../shopping-list-types";

describe("guessShoppingCategory", () => {
  it.each([
    ["rode uien", "vegetables"],
    ["roseval aardappels", "vegetables"],
    ["citroensap", "fruit"],
    ["kipfilet", "meat"],
    ["verse zalmfilet", "fish"],
    ["pancetta", "coldCuts"],
    ["geraspte kaas", "cheese"],
    ["eieren", "dairy"],
    ["kristalsuiker", "bakery"],
    ["cashewnoten", "snacks"],
    ["risottorijst", "pasta"],
    ["runderbouillon", "soups"],
    ["peper", "soups"],
    ["pure chocolade", "sweets"],
    ["honing", "breakfast"],
    ["medjouldadels, ontpit", "bars"],
    ["diepvries doperwten", "frozen"],
    ["espresso", "coffee"],
    ["water", "softDrinks"],
    ["rode wijn", "alcohol"],
    ["wc-papier", "other"],
  ])("puts %s in %s", (name, category) => {
    expect(guessShoppingCategory(name)).toBe(category);
  });

  it("looks at the end of compound words", () => {
    expect(guessShoppingCategory("tomatensoep")).toBe("soups");
    expect(guessShoppingCategory("paprikachips")).toBe("snacks");
    expect(guessShoppingCategory("kokosmelk")).toBe("asian");
    expect(guessShoppingCategory("rode wijnazijn")).toBe("soups");
    expect(guessShoppingCategory("champignons")).toBe("vegetables");
  });

  it("uses the gluten free shelf only for products that are there", () => {
    expect(guessShoppingCategory("bloem", "glutenvrij")).toBe("glutenFree");
    expect(guessShoppingCategory("bloem GV")).toBe("glutenFree");
    expect(guessShoppingCategory("runderbouillon", "glutenvrij")).toBe("soups");
    expect(guessShoppingCategory("sojasaus glutenvrij")).toBe("asian");
  });
});

describe("getShoppingCategory", () => {
  it("prefers the choice of the user, for every form of the name", () => {
    const choices = { ui: "other" as const };
    expect(getShoppingCategory({ name: "Uien (in ringen)" }, choices)).toBe("other");
    expect(getShoppingCategory({ name: "prei" }, choices)).toBe("vegetables");
  });

  it("has a Dutch label for all 21 categories", () => {
    expect(SHOPPING_CATEGORIES).toHaveLength(21);
    expect(Object.keys(nl.shoppingList.categories)).toEqual([...SHOPPING_CATEGORIES]);
  });
});

describe("groupShoppingItems", () => {
  const items = ["wijn", "Ui", "appel", "prei"].map(
    (name, index) =>
      ({ id: name, name, notes: null, sort_order: 10 - index }) as ShoppingListItem,
  );
  const result = (sort: "category" | "name" | "own") =>
    groupShoppingItems(items, sort).map((group) => [
      group.category,
      group.items.map((item) => item.name).join(),
    ]);

  it("follows the shop, the alphabet or the user's own order", () => {
    expect(result("category")).toEqual([
      ["vegetables", "prei,Ui"],
      ["fruit", "appel"],
      ["alcohol", "wijn"],
    ]);
    expect(result("name")).toEqual([[null, "appel,prei,Ui,wijn"]]);
    expect(result("own")).toEqual([[null, "prei,appel,Ui,wijn"]]);
  });
});
