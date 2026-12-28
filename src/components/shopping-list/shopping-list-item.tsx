"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ChevronDown, GripVertical, Trash2 } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";
import { getShoppingDisplay } from "@/lib/shopping-merge";
import { cn } from "@/lib/utils";
import type { ShoppingCategory } from "@/lib/shopping-category";
import type { ShoppingListItem } from "@/lib/shopping-list-types";

interface ShoppingListItemRowProps {
  item: ShoppingListItem;
  category: ShoppingCategory;
  draggable?: boolean;
  /** Opens the panel with the category and store of this item. */
  onEditPlace: (id: string) => void;
  onToggle: (id: string, checked: boolean) => void;
  onDelete: (id: string) => void;
}

export function ShoppingListItemRow({
  item,
  category,
  draggable = false,
  onEditPlace,
  onToggle,
  onDelete,
}: ShoppingListItemRowProps) {
  const t = useTranslations("shoppingList");
  const tUnits = useTranslations("units");
  const display = getShoppingDisplay(item, tUnits);
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id, disabled: !draggable });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-center gap-3 rounded-lg border bg-card px-3 py-3 transition-opacity",
        isDragging && "opacity-50",
        item.checked && "opacity-60"
      )}
    >
      {/* Drag handle */}
      {draggable && (
        <button
          {...attributes}
          {...listeners}
          className="cursor-grab touch-none text-muted-foreground hover:text-foreground focus-visible:outline-none active:cursor-grabbing"
          aria-label="Drag to reorder"
          tabIndex={0}
        >
          <GripVertical className="h-4 w-4" />
        </button>
      )}

      {/* Checkbox */}
      <Checkbox
        checked={item.checked}
        onCheckedChange={() => onToggle(item.id, !item.checked)}
        aria-label={`Mark ${item.name} as ${item.checked ? "unchecked" : "done"}`}
      />

      {/* Item content; on a phone the category only shows in the panel */}
      <button
        type="button"
        data-slot="item-place"
        aria-label={t("placeOf", { name: item.name })}
        onClick={() => onEditPlace(item.id)}
        className="flex min-w-0 flex-1 cursor-pointer items-center justify-start gap-3 text-left"
      >
        <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
          <span
            className={cn(
              "text-sm leading-tight",
              item.checked && "line-through text-muted-foreground"
            )}
          >
            {display.amount && (
              <span className="text-primary font-medium mr-1">
                {display.amount}
              </span>
            )}
            <span>{display.name}</span>
          </span>
          {item.notes && (
            <span className="max-w-full truncate text-xs text-muted-foreground">
              {item.notes}
            </span>
          )}
        </span>
        <span className="hidden shrink-0 items-center gap-1 rounded-md bg-muted px-2 py-1.5 text-xs text-muted-foreground sm:flex">
          {t(`categories.${category}`)}
          <ChevronDown className="h-3.5 w-3.5 opacity-50" />
        </span>
      </button>

      {/* Delete button */}
      <Button
        variant="ghost"
        size="icon"
        className="h-7 w-7 shrink-0 text-muted-foreground hover:text-destructive"
        onClick={() => onDelete(item.id)}
        aria-label={`Delete ${item.name}`}
      >
        <Trash2 className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
