"use client";

import { Suspense, useCallback, useMemo } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { ArrowLeft } from "lucide-react";
import { useRouter } from "@/app/i18n/routing";
import { RecipePrintPreview } from "@/components/recipes/recipe-print-preview";
import { Button } from "@/components/ui/button";
import { PageLoading } from "@/components/ui/page-loading";
import { useAuth } from "@/lib/auth-context";
import { useRecipeQuery } from "@/lib/hooks/use-recipes-query";
import { getIngredientDisplay } from "@/lib/ingredient-display";
import { scaleRecipe } from "@/lib/recipe-utils";
import { useRecipeTranslations } from "@/messages";
import type { Recipe, RecipeIngredient } from "@/types/recipe";
import {
  IngredientFormatterService,
  createTranslationAdapter,
} from "@/utils/ingredient-pluralization";

function getTags(recipe: Recipe): [type: string, value: string][] {
  const groups: [string, string[] | undefined][] = [
    ["cuisine", recipe.cuisine ? [recipe.cuisine] : []],
    ["dietType", recipe.diet_types],
    ["cookingMethod", recipe.cooking_methods],
    ["dishType", recipe.dish_types],
    ["protein", recipe.proteins],
    ["occasion", recipe.occasions],
    ["characteristic", recipe.characteristics],
  ];
  return groups.flatMap(([type, values]) =>
    (values ?? []).map((value): [string, string] => [type, value])
  );
}

function RecipePrintContent() {
  const { id } = useParams();
  const recipeId = typeof id === "string" ? id : "";
  const servings = Number(useSearchParams().get("servings"));
  const router = useRouter();
  const { loading: authLoading } = useAuth();
  const { data: recipe, isLoading, isError } = useRecipeQuery(recipeId);
  const t = useTranslations("recipes");
  const tUnits = useTranslations("units");
  const tIngredientPlurals = useTranslations("ingredientPlurals");
  const { translateCategory, translateSeason, translateTag } =
    useRecipeTranslations();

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
  const scaledRecipe = useMemo(() => {
    if (!recipe) return null;
    const shouldScale =
      Number.isInteger(servings) &&
      servings > 0 &&
      recipe.servings > 0 &&
      servings !== recipe.servings;
    return shouldScale ? scaleRecipe(recipe, servings) : recipe;
  }, [recipe, servings]);

  const goToRecipe = () => router.push(`/recipes/${recipeId}`);

  if (authLoading || isLoading) {
    return <PageLoading />;
  }

  if (isError || !scaledRecipe) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <p className="text-muted-foreground mb-6">{t("failedToLoad")}</p>
        <Button onClick={() => router.push("/recipes")} variant="outline">
          <ArrowLeft className="mr-2 h-4 w-4" />
          {t("backToRecipes")}
        </Button>
      </div>
    );
  }

  return (
    <RecipePrintPreview
      recipe={scaledRecipe}
      category={translateCategory(scaledRecipe.category)}
      season={
        scaledRecipe.season ? translateSeason(scaledRecipe.season) : null
      }
      tags={getTags(scaledRecipe).map(([type, value]) =>
        translateTag(type, value)
      )}
      formatIngredient={formatIngredient}
      t={t}
      onBack={goToRecipe}
    />
  );
}

export default function RecipePrintPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <RecipePrintContent />
    </Suspense>
  );
}
