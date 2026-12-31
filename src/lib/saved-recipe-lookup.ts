import { OpenAI } from "openai";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { recipes } from "@/db/schema";
import { toRecipeResponse } from "./recipe-response-mapper";
import { describeRecipe } from "./recipe-text";
import { matchRecipeTitle } from "./recipe-title-match";

export const FIND_SAVED_RECIPE = "find_saved_recipe";

export const findSavedRecipeFunction: OpenAI.Chat.Completions.ChatCompletionTool = {
  type: "function",
  function: {
    name: FIND_SAVED_RECIPE,
    description:
      "Read a recipe that the user saved in their own collection, by title. Use this whenever the user refers to one of their existing recipes, for example to make a variant of it.",
    parameters: {
      type: "object",
      properties: {
        title: {
          type: "string",
          description:
            "The title as the user wrote it, without words that describe the requested change",
        },
        is_exact: {
          type: "boolean",
          description:
            "True only when the user has chosen this title from titles that you listed earlier",
        },
      },
      required: ["title"],
    },
  },
};

const listTitles = (found: Array<{ title: string }>) =>
  found.map(({ title }) => `- ${title}`).join("\n");

/** Reads a recipe of this user and returns what the AI needs to know, also when nothing fits. */
export async function lookUpSavedRecipe(userId: string, args: string): Promise<string> {
  let title = "";
  let isExact = false;
  try {
    const parsed = JSON.parse(args) as { title?: unknown; is_exact?: unknown };
    title = typeof parsed.title === "string" ? parsed.title : "";
    isExact = parsed.is_exact === true;
  } catch {
    // Without a title nothing is found, which is what the AI is told
  }

  const titles = await db
    .select({ id: recipes.id, title: recipes.title })
    .from(recipes)
    .where(eq(recipes.userId, userId));
  const match = matchRecipeTitle(title, titles, isExact);

  if (match.status === "ambiguous") {
    return `Several saved recipes fit this title:\n${listTitles(match.suggestions)}\nList these titles, ask the user which one they mean and do not fill the form yet.`;
  }

  const [row] =
    match.status === "found"
      ? await db
          .select()
          .from(recipes)
          .where(and(eq(recipes.id, match.recipe.id), eq(recipes.userId, userId)))
      : [];
  if (!row) {
    const suggestions = match.status === "not_found" ? match.suggestions : [];
    return `No saved recipe has this title. Tell the user so and do NOT make up a recipe.${
      suggestions.length ? ` Mention these titles that look like it:\n${listTitles(suggestions)}` : ""
    }`;
  }

  return `The saved recipe:\n${describeRecipe(toRecipeResponse(row))}`;
}
