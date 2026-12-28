import { describe, expect, it } from "vitest";
import { splitIntoSections, withoutDefaultSection } from "../recipe-sections";

const items = (...names: string[]) =>
  names.map((name) => ({ id: name, name, amount: 1, unit: "st" }));
const summary = (sections: ReturnType<typeof splitIntoSections>) =>
  sections.map(({ title, instructions, ingredients }) => [
    title,
    instructions,
    ingredients.map(({ name }) => name),
  ]);

describe("splitIntoSections", () => {
  it("keeps a recipe without headings in one section", () => {
    const description = "1. Snijd de ui.\n2. **Goed** roeren.";
    expect(
      summary(splitIntoSections({ ingredients: items("ui"), description }, "Basis"))
    ).toEqual([["Basis", description, ["ui"]]]);
    expect(summary(splitIntoSections({ ingredients: [], description: "" }, "Basis")))
      .toEqual([["Basis", "", []]]);
  });

  it("turns headings into sections and divides the ingredients", () => {
    const description =
      "**Salade**\n1. Snijd de sla.\n\n## Dressing:\n1. Meng olie en ponzu.\r\n2. Roer.";
    const ingredients = items("romaine sla", "ponzu voor dressing", "olie", "kaviaar");
    expect(summary(splitIntoSections({ ingredients, description }, "Basis"))).toEqual([
      ["Salade", "1. Snijd de sla.", ["romaine sla", "kaviaar"]],
      ["Dressing", "1. Meng olie en ponzu.\n2. Roer.", ["ponzu voor dressing", "olie"]],
    ]);
  });

  it("keeps the text before the first heading", () => {
    const sections = splitIntoSections(
      { ingredients: [], description: "Verwarm de oven.\n**Deeg**\nKneed." },
      "Basis"
    );
    expect(sections.map(({ title }) => title)).toEqual(["Basis", "Deeg"]);
  });
});

describe("withoutDefaultSection", () => {
  const section = { id: "1", title: "Basis", instructions: "Kook.", ingredients: items("ui") };
  const recipe = { ingredients: [], description: "", sections: [section] };

  it("saves one section with the default title as a simple recipe", () => {
    const simple = { ingredients: section.ingredients, description: "Kook.", sections: [] };
    expect(withoutDefaultSection(recipe, "Basis")).toEqual(simple);
    expect(
      withoutDefaultSection({ ...recipe, sections: [{ ...section, title: " " }] }, "Basis")
    ).toEqual(simple);
  });

  it("keeps sections that were named or added", () => {
    for (const sections of [[{ ...section, title: "Saus" }], [section, section], []]) {
      expect(withoutDefaultSection({ ...recipe, sections }, "Basis").sections).toEqual(sections);
    }
  });
});
