"use client";

import { ArrowDownAZ, GripVertical, Store, Tags } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SHOPPING_SORTS, type ShoppingSort } from "@/lib/shopping-sort";

const ICONS = { store: Store, category: Tags, name: ArrowDownAZ, own: GripVertical };

interface SortControlProps {
  value: ShoppingSort;
  onChange: (sort: ShoppingSort) => void;
}

export function SortControl({ value, onChange }: SortControlProps) {
  const t = useTranslations("shoppingList");

  return (
    <Select value={value} onValueChange={(sort) => onChange(sort as ShoppingSort)}>
      <SelectTrigger
        size="sm"
        aria-label={t("sortLabel")}
        className="w-auto bg-background font-medium"
      >
        <span className="font-normal text-muted-foreground">
          {t("sortLabel")}:
        </span>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {SHOPPING_SORTS.map((sort) => {
          const Icon = ICONS[sort];
          return (
            <SelectItem key={sort} value={sort}>
              <Icon />
              {t(`sort.${sort}`)}
            </SelectItem>
          );
        })}
      </SelectContent>
    </Select>
  );
}
