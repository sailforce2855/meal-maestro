import { matchRecipeTitle } from "../recipe-title-match";

const recipes = [
  "Broodjes meergranen",
  "Crème brûlée",
  "Gerookte kipfilet",
  "Gerookte kipfilet van de barbecue (gepekeld)",
  "Gerookte warme kipfilet",
  "Mango-kwarktaart met passievruchttopping",
  "Pizza glutenvrij",
].map((title) => ({ title }));

const find = (query: string, isExact?: boolean) => {
  const match = matchRecipeTitle(query, recipes, isExact);
  return match.status === "found"
    ? match.recipe.title
    : [match.status, ...match.suggestions.map(({ title }) => title)];
};

describe("matchRecipeTitle", () => {
  it.each([
    ["Broodjes meergranen", "Broodjes meergranen"],
    ["het recept meergranen broodje", "Broodjes meergranen"],
    ["creme brulee", "Crème brûlée"],
    ["kwarktaart", "Mango-kwarktaart met passievruchttopping"],
    ["warme kipfilet", "Gerookte warme kipfilet"],
  ])("finds %s", (query, title) => {
    expect(find(query)).toBe(title);
  });

  it("lets the user choose when several titles fit", () => {
    expect(find("gerookte kipfilet")).toEqual([
      "ambiguous",
      "Gerookte kipfilet",
      "Gerookte kipfilet van de barbecue (gepekeld)",
      "Gerookte warme kipfilet",
    ]);
    expect(find("gerookte kipfilet", true)).toBe("Gerookte kipfilet");
  });

  it("only suggests titles when no title fits completely", () => {
    expect(find("pizza salami")).toEqual(["not_found", "Pizza glutenvrij"]);
    expect(find("appeltaart")).toEqual(["not_found"]);
    expect(find("")).toEqual(["not_found"]);
  });
});
