"use client";

import { Heart } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useFavoriteMutation } from "@/lib/hooks/use-recipes-query";
import { cn } from "@/lib/utils";
import type { Recipe } from "@/types/recipe";

interface FavoriteButtonProps {
  recipe: Pick<Recipe, "id" | "title" | "is_favorite">;
  className?: string;
  iconClassName?: string;
}

/** The heart that marks a recipe as favorite with one tap. */
export function FavoriteButton({
  recipe,
  className,
  iconClassName = "size-5",
}: FavoriteButtonProps) {
  const t = useTranslations("recipeTable");
  const favorite = useFavoriteMutation();
  const isFavorite = Boolean(recipe.is_favorite);

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-pressed={isFavorite}
      aria-label={t("favoriteLabel", { title: recipe.title })}
      title={t(isFavorite ? "removeFavorite" : "addFavorite")}
      onClick={() =>
        favorite.mutate(
          { id: recipe.id, isFavorite: !isFavorite },
          { onError: () => toast.error(t("favoriteError")) }
        )
      }
      className={cn("rounded-full", className)}
    >
      <Heart
        className={cn(
          iconClassName,
          isFavorite && "fill-favorite text-favorite"
        )}
      />
    </Button>
  );
}
