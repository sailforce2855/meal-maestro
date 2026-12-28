import type { RecipeIngredient, RecipeSection } from "@/types/recipe";

type SectionContent = Omit<RecipeSection, "id">;

interface FlatRecipe {
  ingredients: RecipeIngredient[];
  description: string;
}

/** A line that is only a heading: "**Dressing**" or "## Dressing". */
const HEADING = /^\s*(?:\*\*([^*]+)\*\*|#{1,6}\s+(.+?))\s*:?\s*$/;

/** How many words of the ingredient occur in the title or steps of a section. */
function countMatches({ name }: RecipeIngredient, section: SectionContent) {
  const text = `${section.title} ${section.instructions}`.toLowerCase();
  const words = name.toLowerCase().match(/[\p{L}\d]{3,}/gu) ?? [];
  return words.filter((word) => text.includes(word)).length;
}

/**
 * Divides a recipe without sections. Headings in the instructions become
 * sections, and each ingredient goes to the section that mentions it most.
 */
export function splitIntoSections(
  { ingredients, description }: FlatRecipe,
  defaultTitle: string
): SectionContent[] {
  const parts: { title: string; lines: string[] }[] = [
    { title: defaultTitle, lines: [] },
  ];
  for (const line of description.split(/\r?\n/)) {
    const heading = line.match(HEADING);
    if (heading) {
      const title = (heading[1] ?? heading[2]).trim().replace(/:$/, "");
      parts.push({ title, lines: [] });
    } else {
      parts[parts.length - 1].lines.push(line);
    }
  }

  const sections = parts
    .map(({ title, lines }): SectionContent => ({
      title,
      instructions: lines.join("\n").trim(),
      ingredients: [],
    }))
    // The text before the first heading is often empty
    .filter(({ instructions }, index) => index > 0 || instructions);
  if (sections.length < 2) {
    return [
      {
        title: sections[0]?.title ?? defaultTitle,
        instructions: sections[0]?.instructions ?? "",
        ingredients,
      },
    ];
  }

  for (const ingredient of ingredients) {
    const matches = sections.map((section) => countMatches(ingredient, section));
    sections[matches.indexOf(Math.max(...matches))].ingredients.push(ingredient);
  }
  return sections;
}

/** One section that still has the default title is just a recipe without sections. */
export function withoutDefaultSection<
  T extends FlatRecipe & { sections?: RecipeSection[] | null },
>(recipe: T, defaultTitle: string): T {
  const [section, ...others] = recipe.sections ?? [];
  const title = section?.title.trim();
  if (!section || others.length > 0 || (title && title !== defaultTitle)) {
    return recipe;
  }
  return {
    ...recipe,
    sections: [],
    ingredients: section.ingredients,
    description: section.instructions,
  };
}
