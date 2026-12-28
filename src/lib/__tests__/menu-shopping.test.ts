import { describe, expect, it } from "vitest";
import { combineMenuIngredients } from "../menu-shopping";
import type { Recipe, RecipeIngredient } from "@/types/recipe";

const item = (
  name: string,
  amount: number | null,
  unit: string | null,
  notes?: string,
): RecipeIngredient => ({ id: name, name, amount, unit, notes });

const dish = (
  title: string,
  servings: number,
  ingredients: RecipeIngredient[],
  sections: RecipeIngredient[][] = [],
) =>
  ({
    id: title,
    title,
    servings,
    ingredients,
    sections: sections.map((list, index) => ({
      id: String(index), title: "", instructions: "", ingredients: list,
    })),
  }) as unknown as Recipe;

const summary = (dishes: Recipe[], servings: number) =>
  combineMenuIngredients(dishes, servings).map(
    ({ name, amount, unit, dishes: titles }) => [name, amount, unit, titles.join("+")],
  );

describe("combineMenuIngredients", () => {
  it("scales every dish from its own servings and adds up equal ingredients", () => {
    const soup = dish("Soup", 4, [item("Mirin", 20, "ml"), item("Ui", 1, null)]);
    const fish = dish("Fish", 2, [item("mirin ", 30, "ml"), item("ui", 2, null)]);
    expect(summary([soup, fish], 4)).toEqual([
      ["Mirin", 80, "ml", "Soup+Fish"],
      ["Ui", 5, null, "Soup+Fish"],
    ]);
  });

  it("converts related units and keeps unrelated units apart", () => {
    const a = dish("A", 2, [item("meel", 600, "g"), item("boter", 100, "g")]);
    const b = dish("B", 2, [item("meel", 0.9, "kg"), item("boter", 2, "tbsp")]);
    expect(summary([a, b], 2)).toEqual([
      ["meel", 1.5, "kg", "A+B"],
      ["boter", 100, "g", "A"],
      ["boter", 2, "tbsp", "B"],
    ]);
  });

  it("lists ingredients without an amount once, apart from measured ones", () => {
    const a = dish("A", 2, [item("zout", null, null), item("zout", 5, "g")]);
    const b = dish("B", 2, [item("Zout", null, null)]);
    expect(summary([a, b], 2)).toEqual([
      ["zout", null, null, "A+B"],
      ["zout", 5, "g", "A"],
    ]);
  });

  it("uses the sections of a recipe and drops the preparation", () => {
    const cake = dish("Cake", 8, [item("oud", 1, null)], [
      [item("suiker", 80, "g", "fijn")],
      [item("suiker", 40, "g", "bruin")],
    ]);
    const [sugar, ...rest] = combineMenuIngredients([cake], 4);
    expect(rest).toEqual([]);
    expect(sugar).toMatchObject({ amount: 60, unit: "g", notes: "", dishes: ["Cake"] });
  });

  it("keeps different purchases apart", () => {
    const flour = item("bloem", 80, "g");
    const cake = dish("Cake", 4, [flour, { ...flour, purchase: "glutenvrij" }]);
    expect(
      combineMenuIngredients([cake, cake], 4).map(({ amount, notes }) => [amount, notes]),
    ).toEqual([[160, ""], [160, "glutenvrij"]]);
  });

  it("remembers the dish, the section and the amount of the recipe", () => {
    const cake = dish("Cake", 4, [], [[item("ui", 150, "g")], [item("uien", 1, "st")]]);
    cake.sections?.forEach((section, index) => (section.title = ["Vulling", "Saus"][index]));
    const soup = dish("Soep", 2, [item("ui", 1, "st"), item("ui", 1, "st")]);
    const [onions, ...rest] = combineMenuIngredients([cake, soup], 4);
    expect(rest).toEqual([]);
    expect(onions.sources).toEqual([
      { recipe: "Cake", section: "Vulling", amount: 150, unit: "g" },
      { recipe: "Cake", section: "Saus", amount: 1, unit: "st" },
      { recipe: "Soep", section: "", amount: 4, unit: "st" },
    ]);
  });

  it("leaves the recipes unchanged", () => {
    const a = dish("A", 2, [item("ui", 1, null)]);
    combineMenuIngredients([a, { ...a, id: "B" }], 6);
    expect(a.ingredients[0].amount).toBe(1);
  });
});
