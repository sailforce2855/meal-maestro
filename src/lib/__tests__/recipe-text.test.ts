import { describeRecipe } from "../recipe-text";

describe("describeRecipe", () => {
  it("contains every section, ingredient and step", () => {
    const text = describeRecipe({
      title: "Broodjes",
      servings: 24,
      description: "",
      ingredients: [{ name: "bloem", amount: 825, unit: "g" }],
      sections: [
        {
          title: "Deeg",
          ingredients: [
            { name: "bloem", amount: 825, unit: "g", purchase: "volkoren", notes: "gezeefd" },
            { name: "zout", amount: null, unit: null },
          ],
          instructions: "1. Kneed.\n2. Laat rijzen.",
        },
      ],
    });

    expect(text).toBe(
      'Title: "Broodjes"\nServings: 24\nSection "Deeg"\n' +
        "Ingredients: 825 g bloem (purchase: volkoren; notes: gezeefd), zout\n" +
        "Instructions:\n1. Kneed.\n2. Laat rijzen."
    );
  });

  it("does not cut off the steps of a recipe without sections", () => {
    const description = `1. ${"Roer goed. ".repeat(40).trim()}`;
    expect(describeRecipe({ sections: [], description })).toBe(`Instructions: ${description}`);
  });

  it("leaves out the personal notes and an empty form", () => {
    const recipe = { title: "Soep", notes: "Voor de buren" };
    expect(describeRecipe(recipe)).toBe('Title: "Soep"');
    expect(
      describeRecipe({
        title: "",
        ingredients: [{ name: "" }],
        sections: [{ title: "Basis", instructions: "", ingredients: [{ name: "" }] }],
      })
    ).toBe("");
  });
});
