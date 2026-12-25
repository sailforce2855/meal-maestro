import { RecipeCategory } from "@/types/recipe";
import type { Menu } from "@/types/menu";

export const DEFAULT_MENU_SERVINGS = 4;
export const MAX_MENU_SERVINGS = 100;

const COURSE_ORDER: string[] = [
  RecipeCategory.BREAKFAST,
  RecipeCategory.BRUNCH,
  RecipeCategory.LUNCH,
  RecipeCategory.SNACK,
  RecipeCategory.APPETIZER,
  RecipeCategory.SOUP,
  RecipeCategory.MAIN_COURSE,
  RecipeCategory.SIDE_DISH,
  RecipeCategory.DESSERT,
  RecipeCategory.PASTRY,
];

const courseIndex = (category: string) => {
  const index = COURSE_ORDER.indexOf(category);
  return index === -1 ? COURSE_ORDER.length : index;
};

/** Orders dishes the way they are served; dishes of the same course keep their order. */
export function sortByCourse<T extends { category: string }>(dishes: T[]): T[] {
  return [...dishes].sort(
    (a, b) => courseIndex(a.category) - courseIndex(b.category),
  );
}

/** The dishes of a menu in serving order, without recipes that were deleted. */
export function getMenuDishes<T extends { id: string }>(
  menu: Pick<Menu, "recipe_ids">,
  recipes: T[],
): T[] {
  const byId = new Map(recipes.map((recipe) => [recipe.id, recipe]));
  return menu.recipe_ids.flatMap((id) => byId.get(id) ?? []);
}

export function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (to < 0 || to >= items.length) return items;
  const next = [...items];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

/** Formats YYYY-MM-DD as a full date without shifting it to another day. */
export function formatMenuDate(date: string, locale: string): string {
  const [year, month, day] = date.split("-").map(Number);
  const text = new Intl.DateTimeFormat(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
  return text.charAt(0).toUpperCase() + text.slice(1);
}
