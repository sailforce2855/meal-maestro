"use client";

import { useTranslations } from "next-intl";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  SHOPPING_CATEGORIES,
  type ShoppingCategory,
} from "@/lib/shopping-category";

interface CategorySelectProps {
  itemName: string;
  value: ShoppingCategory;
  onChange: (category: ShoppingCategory) => void;
}

/** Shows the category of an item; choosing another one is remembered. */
export function CategorySelect({
  itemName,
  value,
  onChange,
}: CategorySelectProps) {
  const t = useTranslations("shoppingList");

  return (
    <Select
      value={value}
      onValueChange={(category) => onChange(category as ShoppingCategory)}
    >
      <SelectTrigger
        size="sm"
        aria-label={t("categoryOf", { name: itemName })}
        className="gap-1 border-transparent bg-muted px-2 text-xs text-muted-foreground shadow-none data-[size=sm]:h-7"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {SHOPPING_CATEGORIES.map((category) => (
          <SelectItem key={category} value={category}>
            {t(`categories.${category}`)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
