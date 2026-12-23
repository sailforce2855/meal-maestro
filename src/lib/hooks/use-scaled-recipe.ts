"use client";

import { useCallback, useMemo } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useAuth } from "@/lib/auth-context";
import { useRecipeQuery } from "@/lib/hooks/use-recipes-query";
import { getIngredientDisplay } from "@/lib/ingredient-display";
import { scaleRecipe } from "@/lib/recipe-utils";
import type { RecipeIngredient } from "@/types/recipe";
import {
  IngredientFormatterService,
  createTranslationAdapter,
} from "@/utils/ingredient-pluralization";

/** The recipe of the current route, scaled to `?servings=N` when given. */
export function useScaledRecipe() {
  const { id } = useParams();
  const recipeId = typeof id === "string" ? id : "";
  const servings = Number(useSearchParams().get("servings"));
  const { loading: authLoading } = useAuth();
  const { data, isLoading, isError } = useRecipeQuery(recipeId);
  const tUnits = useTranslations("units");
  const tIngredientPlurals = useTranslations("ingredientPlurals");

  const formatter = useMemo(
    () =>
      new IngredientFormatterService(
        createTranslationAdapter(tUnits, tIngredientPlurals)
      ),
    [tUnits, tIngredientPlurals]
  );
  const formatIngredient = useCallback(
    (ingredient: RecipeIngredient) =>
      getIngredientDisplay(ingredient, formatter, tUnits),
    [formatter, tUnits]
  );
  const recipe = useMemo(() => {
    if (!data || isError) return null;
    const shouldScale =
      Number.isInteger(servings) &&
      servings > 0 &&
      data.servings > 0 &&
      servings !== data.servings;
    return shouldScale ? scaleRecipe(data, servings) : data;
  }, [data, isError, servings]);

  return {
    recipeId,
    recipe,
    isLoading: authLoading || isLoading,
    formatIngredient,
  };
}
