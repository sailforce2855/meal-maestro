"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { ShoppingStore } from "@/lib/shopping-stores";
import { cn } from "@/lib/utils";

interface StoreFilterProps {
  stores: (ShoppingStore & { count: number })[];
  /** Id of the chosen store, or an empty string for all. */
  value: string;
  onChange: (storeId: string) => void;
}

export function StoreFilter({ stores, value, onChange }: StoreFilterProps) {
  const t = useTranslations("shoppingList");
  const activeRef = useRef<HTMLButtonElement>(null);
  const total = stores.reduce((sum, store) => sum + store.count, 0);

  // On a phone the chosen store can be outside the visible part of the row
  useEffect(() => {
    activeRef.current?.scrollIntoView?.({ block: "nearest", inline: "center" });
  }, [value]);

  return (
    <div
      role="group"
      aria-label={t("storeFilter")}
      className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
    >
      {[{ id: "", name: t("allStores"), count: total }, ...stores].map(
        ({ id, name, count }) => {
          const isActive = id === value;
          return (
            <Button
              key={id}
              ref={isActive ? activeRef : undefined}
              variant="outline"
              size="sm"
              aria-pressed={isActive}
              onClick={() => onChange(id)}
              className={cn(isActive && "border-primary text-primary")}
            >
              {name}
              <span className="font-normal opacity-70">{count}</span>
            </Button>
          );
        }
      )}
    </div>
  );
}
