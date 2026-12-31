import { describe, expect, it } from "vitest";
import nl from "@/messages/main-nl.json";
import {
  getShoppingCategory,
  guessShoppingCategory,
  SHOPPING_CATEGORIES,
} from "../shopping-category";

describe("guessShoppingCategory", () => {
  it.each([
    ["rode uien", "vegetables"],
    ["roseval aardappels", "vegetables"],
    ["citroensap", "fruit"],
    ["kipfilet", "meat"],
    ["verse zalmfilet", "fish"],
    ["sint-jakobsschelpen", "fish"],
    ["sake", "alcohol"],
    ["roze peperbessen", "soups"],
    ["gemberpoeder", "soups"],
    ["steranijs", "soups"],
    ["tabasco", "soups"],
    ["winterpeen", "vegetables"],
    ["betelblad", "asian"],
    ["havervlokken", "breakfast"],
    ["maanzaad", "bakery"],
    ["macarons", "sweets"],
    ["palmsuiker", "bakery"],
    ["zwarte sesamzaadjes", "asian"],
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
