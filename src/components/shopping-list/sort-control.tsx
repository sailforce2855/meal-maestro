"use client";

import { ArrowDownAZ, GripVertical, Store, Tags } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { SHOPPING_SORTS, type ShoppingSort } from "@/lib/shopping-sort";
import { cn } from "@/lib/utils";

const ICONS = { store: Store, category: Tags, name: ArrowDownAZ, own: GripVertical };

interface SortControlProps {
  value: ShoppingSort;
  onChange: (sort: ShoppingSort) => void;
}

export function SortControl({ value, onChange }: SortControlProps) {
  const t = useTranslations("shoppingList");

  return (
    <div
      role="group"
      aria-label={t("sortLabel")}
      className="flex flex-wrap items-center gap-2"
    >
      <span className="text-sm text-muted-foreground">{t("sortLabel")}</span>
      {SHOPPING_SORTS.map((sort) => {
        const Icon = ICONS[sort];
        const isActive = sort === value;
        return (
          <Button
            key={sort}
            variant="outline"
            size="sm"
            aria-pressed={isActive}
            onClick={() => onChange(sort)}
            className={cn(isActive && "border-primary text-primary")}
          >
            <Icon />
            {t(`sort.${sort}`)}
          </Button>
        );
      })}
    </div>
  );
}
