"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/app/i18n/routing";
import { Card, CardContent } from "@/components/ui/card";
import { formatMenuDate, getMenuDishes } from "@/lib/menu-utils";
import type { Menu } from "@/types/menu";
import type { Recipe } from "@/types/recipe";
import { DishImage } from "./dish-image";

interface MenuListProps {
  menus: Menu[];
  recipes: Recipe[];
}

export function MenuList({ menus, recipes }: MenuListProps) {
  const t = useTranslations("menus");
  const locale = useLocale();

  return (
    <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {menus.map((menu) => {
        const dishes = getMenuDishes(menu, recipes);
        return (
          <li key={menu.id}>
            <Link href={`/menus/${menu.id}`} className="block h-full">
              <Card className="h-full py-4 transition hover:border-primary/50 hover:shadow-lg">
                <CardContent className="space-y-3 px-4">
                  <div>
                    <h2 className="text-lg font-semibold">{menu.name}</h2>
                    <p className="text-sm text-muted-foreground">
                      {[
                        menu.event_date && formatMenuDate(menu.event_date, locale),
                        t("people", { count: menu.servings }),
                        t("dishCount", { count: dishes.length }),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <ul className="space-y-2">
                    {dishes.map((dish) => (
                      <li key={dish.id} className="flex items-center gap-3 text-sm">
                        <DishImage src={dish.image_url} className="h-9 w-12" />
                        <span className="min-w-0 truncate">{dish.title}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
