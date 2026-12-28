"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { ShoppingCart, ChevronDown, ChevronRight } from "lucide-react";
import {
  DndContext,
  closestCenter,
  DragEndEvent,
  useSensor,
  useSensors,
  MouseSensor,
  TouchSensor,
  KeyboardSensor,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { toast } from "sonner";

import { ShoppingListItemRow } from "@/components/shopping-list/shopping-list-item";
import { AddItemBar } from "@/components/shopping-list/add-item-bar";
import { ListActions } from "@/components/shopping-list/list-actions";
import { ShoppingListPrint } from "@/components/shopping-list/shopping-list-print";
import { ItemPlaceDialog } from "@/components/shopping-list/item-place-dialog";
import { SortControl } from "@/components/shopping-list/sort-control";
import { StoreFilter } from "@/components/shopping-list/store-filter";
import {
  useSetProductStore,
  useStoreSettings,
} from "@/lib/hooks/use-store-settings";
import {
  useCategoryChoicesQuery,
  useSetCategoryMutation,
} from "@/lib/hooks/use-category-choices";
import {
  useShoppingListQuery,
  useAddFreeformItemMutation,
  useToggleItemMutation,
  useDeleteItemMutation,
  useReorderItemsMutation,
  useClearCheckedMutation,
  useClearAllMutation,
} from "@/lib/hooks/use-shopping-list-query";
import {
  getShoppingCategory,
  type ShoppingCategory,
} from "@/lib/shopping-category";
import {
  groupByStore,
  groupShoppingItems,
  reorderVisible,
  shoppingSortStore,
  storeFilterStore,
  type PlacedItem,
} from "@/lib/shopping-sort";
import { getCategoryStoreId, getProductStoreId } from "@/lib/shopping-stores";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";

export function ShoppingListPage() {
  const { data: items = [], isLoading } = useShoppingListQuery();
  const addItem = useAddFreeformItemMutation();
  const toggleItem = useToggleItemMutation();
  const deleteItem = useDeleteItemMutation();
  const reorderItems = useReorderItemsMutation();
  const clearChecked = useClearCheckedMutation();
  const clearAll = useClearAllMutation();
  const { data: choices } = useCategoryChoicesQuery();
  const setCategory = useSetCategoryMutation();
  const sort = useSyncExternalStore(
    shoppingSortStore.subscribe,
    shoppingSortStore.get,
    shoppingSortStore.getServer
  );
  const chosenStoreId = useSyncExternalStore(
    storeFilterStore.subscribe,
    storeFilterStore.get,
    storeFilterStore.getServer
  );
  const storeSettings = useStoreSettings();
  const setProductStore = useSetProductStore();
  const [editingId, setEditingId] = useState<string | null>(null);

  const t = useTranslations("shoppingList");
  const [checkedSectionOpen, setCheckedSectionOpen] = useState(true);

  const sensors = useSensors(
    useSensor(MouseSensor, {
      activationConstraint: { distance: 8 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 300, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const placedItems = useMemo(
    () =>
      items.map((item): PlacedItem => {
        const category = getShoppingCategory(item, choices);
        const storeId = getProductStoreId(item.name, category, storeSettings);
        return { item, category, storeId };
      }),
    [items, choices, storeSettings]
  );

  // Ticked items keep their store in the row, so it stays put while shopping
  const usedStores = useMemo(
    () =>
      storeSettings.stores
        .map((store) => ({
          ...store,
          items: placedItems.filter(({ storeId }) => storeId === store.id),
        }))
        .filter((store) => store.items.length > 0)
        .map(({ id, name, items: ofStore }) => ({
          id,
          name,
          count: ofStore.filter(({ item }) => !item.checked).length,
        })),
    [placedItems, storeSettings.stores]
  );
  const filterId =
    usedStores.length > 1 && usedStores.some(({ id }) => id === chosenStoreId)
      ? chosenStoreId
      : "";
  const filterName = usedStores.find(({ id }) => id === filterId)?.name;

  const { groups, printGroups, uncheckedItems, checkedItems } = useMemo(() => {
    const visible = filterId
      ? placedItems.filter(({ storeId }) => storeId === filterId)
      : placedItems;
    // One store needs no store heading, its categories are more useful
    const shownSort = filterId && sort === "store" ? "category" : sort;
    const group = (checked: boolean) =>
      groupShoppingItems(
        visible.filter(({ item }) => item.checked === checked),
        shownSort,
        storeSettings.stores
      );
    const groups = group(false);
    const toBuy = visible.filter(({ item }) => !item.checked);
    const storesToBuy = new Set(toBuy.map(({ storeId }) => storeId)).size;
    return {
      groups,
      // One store needs no store heading on paper either
      printGroups:
        storesToBuy > 1
          ? groupByStore(toBuy, sort, storeSettings.stores)
          : groupShoppingItems(
              toBuy,
              sort === "store" ? "category" : sort,
              storeSettings.stores
            ),
      uncheckedItems: groups.flatMap((g) => g.items.map(({ item }) => item)),
      checkedItems: group(true).flatMap((g) => g.items),
    };
  }, [placedItems, filterId, sort, storeSettings.stores]);

  const uncheckedIds = useMemo(
    () => uncheckedItems.map((item) => item.id),
    [uncheckedItems]
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = uncheckedItems.findIndex((item) => item.id === active.id);
    const newIndex = uncheckedItems.findIndex((item) => item.id === over.id);

    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = arrayMove(uncheckedItems, oldIndex, newIndex);
    const ownOrder = [...items].sort((a, b) => a.sort_order - b.sort_order);
    const newIds = [
      ...reorderVisible(
        ownOrder.filter((item) => !item.checked).map((item) => item.id),
        reordered.map((item) => item.id)
      ),
      ...ownOrder.filter((item) => item.checked).map((item) => item.id),
    ];

    reorderItems.mutate(
      { item_ids: newIds },
      {
        onError: () => toast.error("Failed to reorder items"),
      }
    );
  };

  const handleAdd = (parsed: {
    name: string;
    amount: number | null;
    unit: string | null;
  }) => {
    addItem.mutate(
      { name: parsed.name, amount: parsed.amount, unit: parsed.unit },
      {
        onError: () => toast.error("Failed to add item"),
      }
    );
    // Otherwise the new item seems to disappear
    const category = getShoppingCategory(parsed, choices);
    const storeId = getProductStoreId(parsed.name, category, storeSettings);
    const store = storeSettings.stores.find(({ id }) => id === storeId);
    if (filterId && store && storeId !== filterId) {
      toast.info(t("addedTo", { store: store.name }));
    }
  };

  const handleToggle = (id: string, checked: boolean) => {
    toggleItem.mutate(
      { itemId: id, checked },
      {
        onError: () => toast.error("Failed to update item"),
      }
    );
  };

  const editing = placedItems.find(({ item }) => item.id === editingId) ?? null;
  const usualStoreId =
    editing && getCategoryStoreId(editing.category, storeSettings);

  const handleCategoryChange = (category: ShoppingCategory) => {
    if (!editing) return;
    setCategory.mutate(
      { name: editing.item.name, category },
      { onError: () => toast.error(t("categoryFailed")) }
    );
  };

  const handleStoreChange = (storeId: string) => {
    if (!editing) return;
    setProductStore.mutate(
      {
        name: editing.item.name,
        // The usual store needs no exception, so it keeps following the settings
        store_id: storeId === usualStoreId ? null : storeId,
      },
      { onError: () => toast.error(t("storesFailed")) }
    );
  };

  const handleDelete = (id: string) => {
    deleteItem.mutate(id, {
      onError: () => toast.error("Failed to delete item"),
    });
  };

  const handleClearChecked = () => {
    clearChecked.mutate(undefined, {
      onError: () => toast.error("Failed to clear done items"),
    });
  };

  const handleClearAll = () => {
    clearAll.mutate(undefined, {
      onError: () => toast.error("Failed to clear list"),
    });
  };

  // Reorder excluded — it's optimistic and shouldn't disable the UI
  const isMutating =
    addItem.isPending ||
    toggleItem.isPending ||
    deleteItem.isPending ||
    clearChecked.isPending ||
    clearAll.isPending;

  const hasItems = items.length > 0;
  const hasChecked = checkedItems.length > 0;

  const renderItem = ({ item }: PlacedItem, draggable = false) => (
    <ShoppingListItemRow
      key={item.id}
      item={item}
      draggable={draggable}
      onEditPlace={setEditingId}
      onToggle={handleToggle}
      onDelete={handleDelete}
    />
  );

  return (
    <>
      <div className="container mx-auto px-4 py-8 max-w-2xl print:hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3">
            <ShoppingCart className="h-8 w-8 text-primary" />
            <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
              {t("title")}
            </h1>
          </div>
          {hasItems && (
            <ListActions
              canPrint={uncheckedItems.length > 0}
              storeName={filterName}
              onClearAll={handleClearAll}
              disabled={isMutating}
            />
          )}
        </div>

        {/* Add item bar */}
        <div className="mb-6">
          <AddItemBar onAdd={handleAdd} disabled={isMutating} />
        </div>

        {hasItems && (
          <div className="mb-6 space-y-3">
            {usedStores.length > 1 && (
              <StoreFilter
                stores={usedStores}
                value={filterId}
                onChange={storeFilterStore.set}
              />
            )}
            <SortControl value={sort} onChange={shoppingSortStore.set} />
          </div>
        )}

        {/* Loading state */}
        {isLoading && (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-12 rounded-lg border bg-muted/40 animate-pulse"
              />
            ))}
          </div>
        )}

        {/* Empty state */}
        {!isLoading && !hasItems && (
          <div className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground">
            <ShoppingCart className="h-12 w-12 mb-4 opacity-30" />
            <p className="text-lg font-medium">{t("emptyTitle")}</p>
            <p className="text-sm mt-1">
              {t("emptyDescription")}
            </p>
          </div>
        )}

        {/* Unchecked items — sortable */}
        {!isLoading && uncheckedItems.length > 0 && (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={uncheckedIds}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-6">
                {groups.map(({ heading, items: groupItems }) => {
                  const title =
                    heading &&
                    ("store" in heading
                      ? heading.store.name
                      : t(`categories.${heading.category}`));
                  const key =
                    heading &&
                    ("store" in heading ? heading.store.id : heading.category);
                  return (
                    <section key={key ?? "all"} className="space-y-2">
                      {title && (
                        <h2 className="text-sm font-semibold text-foreground">
                          {title}
                        </h2>
                      )}
                      {groupItems.map((placed) =>
                        renderItem(placed, sort === "own")
                      )}
                    </section>
                  );
                })}
              </div>
            </SortableContext>
          </DndContext>
        )}

        {/* Checked / Done section */}
        {!isLoading && hasChecked && (
          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between gap-3">
              <button
                onClick={() => setCheckedSectionOpen((prev) => !prev)}
                className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors text-left"
                aria-expanded={checkedSectionOpen}
              >
                {checkedSectionOpen ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
                {t("done")} ({checkedItems.length})
              </button>
              {/* This clears all stores, so not while only one is visible */}
              {!filterId && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleClearChecked}
                  disabled={isMutating}
                >
                  {t("clearDone")}
                </Button>
              )}
            </div>

            {checkedSectionOpen && (
              <div className="space-y-2">
                {checkedItems.map((placed) => renderItem(placed))}
              </div>
            )}
          </div>
        )}

        <ItemPlaceDialog
          placed={editing}
          stores={storeSettings.stores}
          usualStoreId={usualStoreId}
          onCategoryChange={handleCategoryChange}
          onStoreChange={handleStoreChange}
          onClose={() => setEditingId(null)}
        />
      </div>
      <ShoppingListPrint title={filterName ?? t("title")} groups={printGroups} />
    </>
  );
}
