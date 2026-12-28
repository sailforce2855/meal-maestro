import { describe, expect, it } from "vitest";
import {
  getShoppingDisplay,
  mergeInto,
  toShoppingIngredient,
  type ShoppingIngredient,
} from "../shopping-merge";

const item = (
  name: string,
  amount: number | null,
  unit: string | null = null,
  notes = ""
): ShoppingIngredient => ({ name, amount, unit, notes });

const combine = (...items: ShoppingIngredient[]) => {
  const list: ShoppingIngredient[] = [];
  for (const raw of items.map(toShoppingIngredient)) {
    if (!mergeInto(list, raw)) list.push(raw);
  }
  return list;
};
const show = (...items: ShoppingIngredient[]) =>
  combine(...items).map((i) => {
    const { amount, name } = getShoppingDisplay(i, (key) => key);
    return `${amount} ${name}`.trim();
  });

describe("merging", () => {
  it("adds up singular and plural, whatever the remark says", () => {
    expect(show(item("ui (gesnipperd)", 1), item("uien", 2, "st", "in ringen"))).toEqual(["3 st uien"]);
    expect(show(item("Ei", 1, "st"), item("eieren", 0.5, "st"))).toEqual(["2 st eieren"]);
    expect(show(item("limoen (sap)", 1, "st"), item("limoen", 1, "st"))).toEqual(["2 st limoenen"]);
  });

  it("moves remarks to the notes", () => {
    expect(combine(item("ui (gesnipperd)", 1), item("ui", 1, null, "in ringen"))[0])
      .toMatchObject({ name: "ui", notes: "gesnipperd, in ringen" });
  });

  it("only keeps what matters in the store, and never adds up different purchases", () => {
    const flour = (amount: number, purchase?: string) => ({
      ...item("bloem", amount, "g", "gezeefd"),
      purchase,
    });
    const list = combine(flour(100, "Glutenvrij"), flour(50, ""), flour(20, "glutenvrij "), flour(5, " "));
    expect(list.map(({ amount, notes }) => [amount, notes])).toEqual([
      [120, expect.stringMatching(/^glutenvrij/i)],
      [55, ""],
    ]);
    // Recipes from before the field: nothing gets lost
    expect(combine(flour(10))[0].notes).toBe("gezeefd");
  });

  it("counts products you buy by the piece, also when a recipe weighs them", () => {
    expect(show(item("eieren", 180, "g"))).toEqual(["4 st eieren"]);
    expect(show(item("citroen", 10, "g"), item("citroenen", 1, "st"))).toEqual(["2 st citroenen"]);
    expect(show(item("rijpe mango's", 0.05, "kg"))).toEqual(["1 st rijpe mango"]);
    expect(show(item("citroensap", 90, "ml"))).toEqual(["90 ml citroensap"]);
    expect(show(item("ui", 1.5, "st"), item("uien", 225, "g"))).toEqual(["4 st uien"]);
    expect(show(item("uien", 225, "g"), item("ui", 75, "g"))).toEqual(["3 st uien"]);
    expect(show(item("wortel", 1, "st"), item("wortel", 100, "g"))).toHaveLength(2);
  });

  it("keeps other varieties and measured from unmeasured apart", () => {
    expect(show(item("ui", 1), item("rode ui", 1))).toEqual(["1 ui", "1 rode ui"]);
    expect(show(item("zout", null), item("zout", 5, "g"))).toHaveLength(2);
  });
});

describe("getShoppingDisplay", () => {
  it("rounds up without decimals", () => {
    expect(show(item("citroen", 0.5, "st"))).toEqual(["1 st citroen"]);
    expect(show(item("ui", 0.3, "st"))).toEqual(["1 st ui"]);
    expect(show(item("zout", 4.5, "g"))).toEqual(["5 g zout"]);
  });

  it("uses the smaller unit instead of a whole extra kilo or litre", () => {
    expect(show(item("riblappen", 1.2, "kg"))).toEqual(["1200 g riblappen"]);
    expect(show(item("melk", 1.255, "l"))).toEqual(["1255 ml melk"]);
    expect(show(item("melk", 2, "l"))).toEqual(["2 l melk"]);
  });

  it("ignores the tiny rest of added thirds", () => {
    expect(show(item("citroen", 0.667, "st"), item("citroen", 0.334, "st"))).toEqual(["1 st citroen"]);
  });
});
