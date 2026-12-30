import { durationToMinutes, pickRecipeDetails } from "../recipe-details";
import { createRecipeFormFunction, updateRecipeForm } from "../recipe-functions";
import { SYSTEM_PROMPT } from "../chat-prompts";
import { FormTransformerService } from "@/components/recipe-edit/services/form-transformer";
import { RecipeCategory, type RecipeInput } from "@/types/recipe";

const details = {
  reference: "Menu number 4",
  prep_time: 35,
  pairing_wine: "Gewurztraminer",
  utensils: ["mixer", "ramekins"],
};

describe("pickRecipeDetails", () => {
  it("cleans up usable values", () => {
    expect(
      pickRecipeDetails({
        reference: "  Cookbook, page 42 ",
        prep_time: "35",
        total_time: 59.6,
        pairing_wine: " Riesling ",
        utensils: "mixer, ramekins\nmixer, ",
      })
    ).toEqual({
      reference: "Cookbook, page 42",
      prep_time: 35,
      total_time: 60,
      pairing_wine: "Riesling",
      utensils: ["mixer", "ramekins"],
    });
  });

  it("leaves out missing and invalid values", () => {
    expect(pickRecipeDetails({})).toEqual({});
    expect(
      pickRecipeDetails({
        reference: " ",
        prep_time: 0,
        total_time: "35 min",
        pairing_wine: null,
        utensils: [null, ""],
      })
    ).toEqual({});
  });

  it("keeps values within the limits of the form", () => {
    const result = pickRecipeDetails({
      pairing_wine: "x".repeat(300),
      utensils: Array.from({ length: 40 }, (_, i) => `item ${i}`),
    });
    expect(result.pairing_wine).toHaveLength(255);
    expect(result.utensils).toHaveLength(30);
  });
});

describe("durationToMinutes", () => {
  it.each([
    ["PT35M", 35],
    ["PT1H30M", 90],
    ["P1DT2H", 1560],
    ["P0DT0H20M0S", 20],
    ["PT0M", undefined],
    ["35 min", undefined],
    [undefined, undefined],
  ])("converts %s", (duration, minutes) => {
    expect(durationToMinutes(duration)).toBe(minutes);
  });
});

describe("recipe details from the AI", () => {
  it("offers every detail field to the AI", () => {
    const tool = createRecipeFormFunction() as unknown as {
      function: { parameters: { properties: Record<string, unknown> } };
    };
    expect(Object.keys(tool.function.parameters.properties)).toEqual(
      expect.arrayContaining([...Object.keys(details), "total_time"])
    );
  });

  it("passes the details on to the form", async () => {
    const { formUpdate } = await updateRecipeForm({ title: "Cake", ...details });
    const form = FormTransformerService.transformAIRecipeData(formUpdate, {
      title: "",
    } as RecipeInput);
    expect(form).toMatchObject({ title: "Cake", ...details });
  });

  it("does not overwrite existing details that the AI leaves out", async () => {
    const current = {
      title: "Cake",
      ingredients: [],
      servings: 4,
      description: "",
      category: RecipeCategory.DESSERT,
      ...details,
    } as RecipeInput;
    const { formUpdate } = await updateRecipeForm({ servings: 6 });
    expect(
      FormTransformerService.transformAIRecipeData(formUpdate, current)
    ).toMatchObject({ servings: 6, ...details });
  });
});

describe("AI instructions for sections", () => {
  it("asks for every step in the sections, since the description is not shown", () => {
    expect(SYSTEM_PROMPT).toContain("Put ALL steps in the instructions of the sections");
    const tool = createRecipeFormFunction() as unknown as {
      function: {
        parameters: { properties: Record<string, { description: string }> };
      };
    };
    const { sections, description } = tool.function.parameters.properties;
    expect(sections.description).toContain("EVERY step");
    expect(description.description).toContain("Omit when using sections");
  });
});
