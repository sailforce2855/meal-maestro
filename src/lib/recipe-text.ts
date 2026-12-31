interface TextIngredient {
  id?: string;
  name: string;
  amount?: number | null;
  unit?: string | null;
  notes?: string | null;
  purchase?: string | null;
}

interface TextSection {
  title: string;
  instructions?: string | null;
  ingredients: TextIngredient[];
}

/** The parts of a recipe that the AI may read. Personal notes are left out on purpose. */
export interface TextRecipe {
  title?: string | null;
  category?: string | null;
  servings?: number | null;
  ingredients?: TextIngredient[] | null;
  sections?: TextSection[] | null;
  description?: string | null;
  tags?: string[] | null;
  season?: string | null;
  cuisine?: string | null;
  diet_types?: string[] | null;
  cooking_methods?: string[] | null;
  dish_types?: string[] | null;
  proteins?: string[] | null;
  occasions?: string[] | null;
  characteristics?: string[] | null;
  reference?: string | null;
  prep_time?: number | null;
  total_time?: number | null;
  pairing_wine?: string | null;
  utensils?: string[] | null;
}

function describeIngredient(ingredient: TextIngredient): string {
  const { amount, unit, name, purchase, notes } = ingredient;
  const extras = [
    purchase?.trim() && `purchase: ${purchase.trim()}`,
    notes?.trim() && `notes: ${notes.trim()}`,
  ].filter(Boolean);
  return [amount, unit, name.trim(), extras.length && `(${extras.join("; ")})`]
    .filter(Boolean)
    .join(" ");
}

function describeIngredients(ingredients?: TextIngredient[] | null): string {
  return (ingredients ?? [])
    .filter((ingredient) => ingredient.name?.trim())
    .map(describeIngredient)
    .join(", ");
}

/** The complete recipe as text for the AI: every section, ingredient and step. */
export function describeRecipe(recipe: TextRecipe): string {
  const sections = (recipe.sections ?? [])
    .map((section) => ({
      title: section.title,
      ingredients: describeIngredients(section.ingredients),
      instructions: section.instructions?.trim() ?? "",
    }))
    .filter((section) => section.ingredients || section.instructions);

  const fields: Array<[string, string | number | null | undefined]> = [
    ["Title", recipe.title && `"${recipe.title}"`],
    ["Category", recipe.category],
    ["Servings", recipe.servings],
    ["Season", recipe.season],
    ["Tags", recipe.tags?.join(", ")],
    ["Cuisine", recipe.cuisine],
    ["Diet types", recipe.diet_types?.join(", ")],
    ["Cooking methods", recipe.cooking_methods?.join(", ")],
    ["Dish types", recipe.dish_types?.join(", ")],
    ["Proteins", recipe.proteins?.join(", ")],
    ["Occasions", recipe.occasions?.join(", ")],
    ["Characteristics", recipe.characteristics?.join(", ")],
    ["Preparation time (minutes)", recipe.prep_time],
    ["Total time (minutes)", recipe.total_time],
    ["Reference", recipe.reference],
    ["Wine", recipe.pairing_wine],
    ["Utensils", recipe.utensils?.join(", ")],
    // The ingredients and description of a recipe with sections repeat these
    ["Ingredients", sections.length ? "" : describeIngredients(recipe.ingredients)],
    ["Instructions", sections.length ? "" : recipe.description?.trim()],
  ];

  return [
    ...fields.filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`),
    ...sections.map(
      (section) =>
        `Section "${section.title}"\nIngredients: ${section.ingredients}\nInstructions:\n${section.instructions}`
    ),
  ].join("\n");
}
