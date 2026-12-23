"use client";

import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/app/i18n/routing";
import { RecipeLoadError } from "@/components/recipes/recipe-load-error";
import { RecipePrintPreview } from "@/components/recipes/recipe-print-preview";
import { PageLoading } from "@/components/ui/page-loading";
import { useScaledRecipe } from "@/lib/hooks/use-scaled-recipe";
import { useRecipeTranslations } from "@/messages";
import type { Recipe } from "@/types/recipe";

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
  const { recipeId, recipe, isLoading, formatIngredient } = useScaledRecipe();
  const router = useRouter();
  const t = useTranslations("recipes");
  const { translateCategory, translateSeason, translateTag } =
    useRecipeTranslations();

  if (isLoading) return <PageLoading />;
  if (!recipe) return <RecipeLoadError />;

  return (
    <RecipePrintPreview
      recipe={recipe}
      category={translateCategory(recipe.category)}
      season={recipe.season ? translateSeason(recipe.season) : null}
      tags={getTags(recipe).map(([type, value]) =>
        translateTag(type, value)
      )}
      formatIngredient={formatIngredient}
      t={t}
      onBack={() => router.push(`/recipes/${recipeId}`)}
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
