"use client";

import { useMemo } from "react";
import { ShoppingCart } from "lucide-react";
import { useTranslations } from "next-intl";
import { useAddToShoppingList } from "@/components/recipes/add-to-shopping-list";
import { IngredientRow } from "@/components/recipes/ingredient-row";
import { ShoppingListActions } from "@/components/recipes/shopping-list-actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getIngredientDisplay } from "@/lib/ingredient-display";
import { combineMenuIngredients } from "@/lib/menu-shopping";
import type { Recipe } from "@/types/recipe";
import {
  IngredientFormatterService,
  createTranslationAdapter,
} from "@/utils/ingredient-pluralization";

interface MenuShoppingProps {
  dishes: Recipe[];
  servings: number;
}

export function MenuShopping({ dishes, servings }: MenuShoppingProps) {
  const t = useTranslations("menus");
  const tUnits = useTranslations("units");
  const tIngredientPlurals = useTranslations("ingredientPlurals");
  const formatter = useMemo(
    () =>
      new IngredientFormatterService(
        createTranslationAdapter(tUnits, tIngredientPlurals)
      ),
    [tUnits, tIngredientPlurals]
  );
  const ingredients = combineMenuIngredients(dishes, servings);
  const shopping = useAddToShoppingList(null, ingredients);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShoppingCart className="h-5 w-5" />
          {t("shopping")}
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          {t("shoppingFor", { count: servings })}
        </p>
      </CardHeader>
      <CardContent>
        {ingredients.map((ingredient) => (
          <IngredientRow
            key={ingredient.id}
            id={ingredient.id}
            display={getIngredientDisplay(ingredient, formatter, tUnits)}
            selection={
              shopping.selectionMode
                ? {
                    checked: shopping.selected.has(ingredient.id),
                    onToggle: () => shopping.toggleIngredient(ingredient.id),
                  }
                : undefined
            }
            extra={
              ingredient.dishes.length > 1 && (
                <span className="block text-xs text-muted-foreground">
                  {t("usedIn", { dishes: ingredient.dishes.join(" + ") })}
                </span>
              )
            }
          />
        ))}
        <ShoppingListActions {...shopping} />
      </CardContent>
    </Card>
  );
}
