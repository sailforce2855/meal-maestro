"use client";

import { useId } from "react";
import { useTranslations } from "next-intl";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ItemSources } from "@/components/shopping-list/item-sources";
import { Label } from "@/components/ui/label";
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
import type { PlacedItem } from "@/lib/shopping-sort";
import type { ShoppingStore } from "@/lib/shopping-stores";

interface ItemPlaceDialogProps {
  /** The item to change; the dialog is closed without one. */
  placed: PlacedItem | null;
  stores: ShoppingStore[];
  /** Where products of this category are usually bought. */
  usualStoreId: string | null;
  onCategoryChange: (category: ShoppingCategory) => void;
  onStoreChange: (storeId: string) => void;
  onClose: () => void;
}

/** What an item is for, and its category and store; slides in at the bottom of a phone. */
export function ItemPlaceDialog({
  placed,
  stores,
  usualStoreId,
  onCategoryChange,
  onStoreChange,
  onClose,
}: ItemPlaceDialogProps) {
  const t = useTranslations("shoppingList");
  const id = useId();
  const usualStore = stores.find((store) => store.id === usualStoreId);

  return (
    <Dialog open={!!placed} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto max-sm:!top-auto max-sm:bottom-0 max-sm:max-w-full max-sm:translate-y-0 max-sm:rounded-b-none sm:max-w-md">
        {placed && (
          <>
            <DialogHeader className="text-left">
              <DialogTitle>{placed.item.name}</DialogTitle>
            </DialogHeader>
            {placed.item.sources && (
              <ItemSources sources={placed.item.sources} />
            )}
            <DialogDescription>{t("placeDescription")}</DialogDescription>
            <div className="space-y-2">
              <Label htmlFor={`${id}-category`}>{t("category")}</Label>
              <Select
                value={placed.category}
                onValueChange={(value) =>
                  onCategoryChange(value as ShoppingCategory)
                }
              >
                <SelectTrigger id={`${id}-category`} className="w-full">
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
            </div>
            <div className="space-y-2">
              <Label htmlFor={`${id}-store`}>{t("store")}</Label>
              <Select value={placed.storeId} onValueChange={onStoreChange}>
                <SelectTrigger id={`${id}-store`} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {stores.map((store) => (
                    <SelectItem key={store.id} value={store.id}>
                      {store.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {usualStore && (
                <p className="text-sm text-muted-foreground">
                  {t("usualStore", {
                    category: t(`categories.${placed.category}`),
                    store: usualStore.name,
                  })}
                </p>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
