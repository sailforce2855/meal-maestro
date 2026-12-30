"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  HandPlatter,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Link, useRouter } from "@/app/i18n/routing";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDuration } from "@/lib/format-duration";
import {
  useDeleteMenuMutation,
  useUpdateMenuMutation,
} from "@/lib/hooks/use-menus-query";
import { formatMenuDate, getMenuDishes, moveItem } from "@/lib/menu-utils";
import { useRecipeTranslations } from "@/messages";
import type { Menu, MenuInput } from "@/types/menu";
import type { Recipe, RecipeCategory } from "@/types/recipe";
import { AddDishDialog } from "./add-dish-dialog";
import { DishImage } from "./dish-image";
import { MenuFormDialog } from "./menu-form-dialog";
import { MenuShopping } from "./menu-shopping";
import { ServingsStepper } from "./servings-stepper";

interface MenuDetailProps {
  menu: Menu;
  recipes: Recipe[];
}

export function MenuDetail({ menu, recipes }: MenuDetailProps) {
  const t = useTranslations("menus");
  const locale = useLocale();
  const router = useRouter();
  const { translateCategory } = useRecipeTranslations();
  const updateMenu = useUpdateMenuMutation();
  const deleteMenu = useDeleteMenuMutation();
  const [editing, setEditing] = useState(false);

  const dishes = getMenuDishes(menu, recipes);

  const save = (updates: Partial<MenuInput>) =>
    updateMenu.mutate(
      { id: menu.id, updates },
      { onError: () => toast.error(t("saveFailed")) }
    );
  const saveDishes = (next: Recipe[]) =>
    save({ recipe_ids: next.map((dish) => dish.id) });

  const handleDelete = () =>
    deleteMenu.mutate(menu.id, {
      onSuccess: () => {
        toast.success(t("deleted"));
        router.push("/menus");
      },
      onError: () => toast.error(t("deleteFailed")),
    });

  return (
    <div className="space-y-6">
      <Button variant="ghost" asChild className="-ml-3">
        <Link href="/menus">
          <ArrowLeft className="h-4 w-4" />
          {t("back")}
        </Link>
      </Button>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="break-words text-2xl font-bold sm:text-3xl">{menu.name}</h1>
          <p className="text-muted-foreground">
            {[
              menu.event_date && formatMenuDate(menu.event_date, locale),
              t("dishCount", { count: dishes.length }),
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ServingsStepper
            value={menu.servings}
            onChange={(servings) => save({ servings })}
          />
          <Button variant="outline" onClick={() => setEditing(true)}>
            <Pencil className="h-4 w-4" />
            {t("edit")}
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline">
                <Trash2 className="h-4 w-4" />
                {t("delete")}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t("deleteTitle")}</AlertDialogTitle>
                <AlertDialogDescription>
                  {t("deleteDescription", { name: menu.name })}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                <AlertDialogAction
                  className={buttonVariants({ variant: "destructive" })}
                  onClick={handleDelete}
                >
                  {t("delete")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[5fr_4fr]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <HandPlatter className="h-5 w-5" />
              {t("dishes")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {dishes.length === 0 && (
              <p className="text-muted-foreground">{t("noDishes")}</p>
            )}
            <ol className="divide-y">
              {dishes.map((dish, index) => (
                <li
                  key={dish.id}
                  className="flex flex-wrap items-center gap-x-2 py-3 first:pt-0 sm:flex-nowrap"
                >
                  <Link
                    href={`/recipes/${dish.id}`}
                    className="group flex min-w-0 flex-1 basis-full items-center gap-4 sm:basis-auto"
                  >
                    <DishImage
                      src={dish.image_url}
                      className="h-16 w-24 sm:h-20 sm:w-28"
                    />
                    <span className="min-w-0 space-y-0.5">
                      <span className="block text-sm font-medium text-primary">
                        {translateCategory(dish.category as RecipeCategory)}
                      </span>
                      <span className="block font-semibold group-hover:underline">
                        {dish.title}
                      </span>
                      {!!dish.total_time && (
                        <span className="block text-sm text-muted-foreground">
                          {formatDuration(dish.total_time, locale)}
                        </span>
                      )}
                    </span>
                  </Link>
                  <div className="ml-auto flex">
                    <Button
                      variant="ghost"
                      size="icon"
                      disabled={index === 0}
                      aria-label={t("moveUp", { title: dish.title })}
                      onClick={() => saveDishes(moveItem(dishes, index, index - 1))}
                    >
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      disabled={index === dishes.length - 1}
                      aria-label={t("moveDown", { title: dish.title })}
                      onClick={() => saveDishes(moveItem(dishes, index, index + 1))}
                    >
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={t("remove", { title: dish.title })}
                      onClick={() => saveDishes(dishes.filter((d) => d !== dish))}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </li>
              ))}
            </ol>
            <AddDishDialog
              recipes={recipes.filter((recipe) => !dishes.includes(recipe))}
              onAdd={(recipe) => saveDishes([...dishes, recipe])}
            />
          </CardContent>
        </Card>
        {dishes.length > 0 && (
          // A different set of dishes starts with a fresh selection
          <MenuShopping
            key={dishes.map((dish) => dish.id).sort().join()}
            dishes={dishes}
            servings={menu.servings}
          />
        )}
      </div>

      <MenuFormDialog
        open={editing}
        onOpenChange={setEditing}
        title={t("editTitle")}
        description={t("editDescription")}
        submitLabel={t("save")}
        initial={menu}
        onSubmit={(details) => {
          save(details);
          setEditing(false);
        }}
      />
    </div>
  );
}
