"use client";

import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/app/i18n/routing";
import { RecipeCookView } from "@/components/recipes/recipe-cook-view";
import { RecipeLoadError } from "@/components/recipes/recipe-load-error";
import { PageLoading } from "@/components/ui/page-loading";
import { useScaledRecipe } from "@/lib/hooks/use-scaled-recipe";

function RecipeCookContent() {
  const { recipeId, recipe, isLoading, formatIngredient } = useScaledRecipe();
  const router = useRouter();
  const t = useTranslations("recipes");

  if (isLoading) return <PageLoading />;
  if (!recipe) return <RecipeLoadError />;

  return (
    <RecipeCookView
      key={recipe.id}
      recipe={recipe}
      formatIngredient={formatIngredient}
      t={t}
      onStop={() => router.push(`/recipes/${recipeId}`)}
    />
  );
}

export default function RecipeCookPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <RecipeCookContent />
    </Suspense>
  );
}
