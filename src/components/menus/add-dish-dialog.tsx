"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useRecipeTranslations } from "@/messages";
import type { Recipe, RecipeCategory } from "@/types/recipe";
import { DishImage } from "./dish-image";

interface AddDishDialogProps {
  recipes: Recipe[];
  onAdd: (recipe: Recipe) => void;
}

export function AddDishDialog({ recipes, onAdd }: AddDishDialogProps) {
  const t = useTranslations("menus");
  const { translateCategory } = useRecipeTranslations();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const query = search.trim().toLowerCase();
  const matches = recipes
    .filter(
      (recipe) =>
        recipe.title.toLowerCase().includes(query) ||
        translateCategory(recipe.category as RecipeCategory)
          .toLowerCase()
          .includes(query)
    )
    .sort((a, b) => a.title.localeCompare(b.title));

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setSearch("");
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline">
          <Plus className="h-4 w-4" />
          {t("addDish")}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("addDish")}</DialogTitle>
          <DialogDescription>{t("addDishDescription")}</DialogDescription>
        </DialogHeader>
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t("searchDish")}
          aria-label={t("searchDish")}
        />
        <div className="h-[45dvh] space-y-1 overflow-y-auto">
          {matches.map((recipe) => (
            <button
              key={recipe.id}
              type="button"
              className="flex w-full items-center justify-start gap-3 rounded-md p-2 text-left hover:bg-accent"
              onClick={() => {
                onAdd(recipe);
                setOpen(false);
                setSearch("");
              }}
            >
              <DishImage src={recipe.image_url} className="h-10 w-14" />
              <span className="min-w-0">
                <span className="block text-sm font-medium">{recipe.title}</span>
                <span className="block text-xs text-muted-foreground">
                  {translateCategory(recipe.category as RecipeCategory)}
                </span>
              </span>
            </button>
          ))}
          {matches.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              {t("noMatches")}
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
