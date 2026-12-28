"use client";

import { useState } from "react";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Plus, Store, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useSaveStorePreferences,
  useStoreSettings,
} from "@/lib/hooks/use-store-settings";
import { SHOPPING_CATEGORIES } from "@/lib/shopping-category";
import {
  getCategoryStoreId,
  MAIN_STORE_ID,
  type ShoppingStore,
  type StorePreferences,
} from "@/lib/shopping-stores";
import { cn } from "@/lib/utils";

const MAX_STORES = 20;
const MAX_NAME_LENGTH = 40;

interface StoreRowProps {
  store: ShoppingStore;
  onRename: (name: string) => void;
  onDelete: () => void;
}

function StoreRow({ store, onRename, onDelete }: StoreRowProps) {
  const t = useTranslations("shoppingList");
  const [name, setName] = useState(store.name);
  const sortable = useSortable({ id: store.id });

  const save = () => {
    const trimmed = name.trim();
    if (!trimmed) setName(store.name);
    else if (trimmed !== store.name) onRename(trimmed);
  };

  return (
    <li
      ref={sortable.setNodeRef}
      style={{
        transform: CSS.Transform.toString(sortable.transform),
        transition: sortable.transition,
      }}
      className={cn(
        "flex items-center gap-2 rounded-lg border bg-card px-2 py-1.5",
        sortable.isDragging && "opacity-50"
      )}
    >
      <button
        type="button"
        {...sortable.attributes}
        {...sortable.listeners}
        aria-label={t("moveStore", { name: store.name })}
        className="cursor-grab touch-none p-1 text-muted-foreground active:cursor-grabbing"
      >
        <GripVertical className="h-4 w-4" />
      </button>
      <Input
        value={name}
        maxLength={MAX_NAME_LENGTH}
        aria-label={t("storeName")}
        onChange={(event) => setName(event.target.value)}
        onBlur={save}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
        }}
        className="flex-1 border-transparent bg-transparent shadow-none"
      />
      {store.id === MAIN_STORE_ID ? (
        <span className="px-2 text-xs text-muted-foreground">
          {t("mainStore")}
        </span>
      ) : (
        <Button
          variant="ghost"
          size="icon"
          onClick={onDelete}
          aria-label={t("deleteStore", { name: store.name })}
          className="h-8 w-8 text-muted-foreground hover:text-destructive"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      )}
    </li>
  );
}

export function StoreSettings() {
  const t = useTranslations("shoppingList");
  const settings = useStoreSettings();
  const { stores, category_stores } = settings;
  const savePreferences = useSaveStorePreferences();
  const [newName, setNewName] = useState("");
  const [toDelete, setToDelete] = useState<ShoppingStore | null>(null);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const save = (change: Partial<StorePreferences>) =>
    savePreferences.mutate(
      { stores, category_stores, ...change },
      { onError: () => toast.error(t("storesFailed")) }
    );

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = stores.findIndex((store) => store.id === active.id);
    const to = stores.findIndex((store) => store.id === over.id);
    if (from >= 0 && to >= 0) save({ stores: arrayMove(stores, from, to) });
  };

  const handleAdd = (event: React.FormEvent) => {
    event.preventDefault();
    const name = newName.trim();
    if (!name) return;
    save({ stores: [...stores, { id: crypto.randomUUID(), name }] });
    setNewName("");
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Store className="h-5 w-5" />
          {t("storesTitle")}
        </CardTitle>
        <CardDescription>{t("storesDescription")}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-8 md:grid-cols-2">
        <div className="space-y-3">
          <h3 className="font-semibold">{t("myStores")}</h3>
          <DndContext
            id="store-settings"
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={stores.map((store) => store.id)}
              strategy={verticalListSortingStrategy}
            >
              <ul className="space-y-2">
                {stores.map((store) => (
                  <StoreRow
                    key={`${store.id}-${store.name}`}
                    store={store}
                    onRename={(name) =>
                      save({
                        stores: stores.map((other) =>
                          other.id === store.id ? { ...other, name } : other
                        ),
                      })
                    }
                    onDelete={() => setToDelete(store)}
                  />
                ))}
              </ul>
            </SortableContext>
          </DndContext>
          {stores.length < MAX_STORES && (
            <form onSubmit={handleAdd} className="flex gap-2">
              <Input
                value={newName}
                maxLength={MAX_NAME_LENGTH}
                placeholder={t("newStore")}
                aria-label={t("newStore")}
                onChange={(event) => setNewName(event.target.value)}
              />
              <Button type="submit" variant="outline" disabled={!newName.trim()}>
                <Plus className="h-4 w-4" />
                {t("addStore")}
              </Button>
            </form>
          )}
        </div>

        <div className="space-y-3">
          <h3 className="font-semibold">{t("storePerCategory")}</h3>
          <ul className="space-y-2">
            {SHOPPING_CATEGORIES.map((category) => (
              <li
                key={category}
                className="flex items-center justify-between gap-3"
              >
                <span className="text-sm">{t(`categories.${category}`)}</span>
                <Select
                  value={getCategoryStoreId(category, settings)}
                  onValueChange={(storeId) =>
                    save({
                      category_stores: {
                        ...category_stores,
                        [category]: storeId,
                      },
                    })
                  }
                >
                  <SelectTrigger
                    size="sm"
                    className="w-40 shrink-0"
                    aria-label={t("storeFor", {
                      category: t(`categories.${category}`),
                    })}
                  >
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
              </li>
            ))}
          </ul>
        </div>
      </CardContent>

      <AlertDialog
        open={!!toDelete}
        onOpenChange={(open) => !open && setToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("deleteStoreTitle", { name: toDelete?.name ?? "" })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("deleteStoreDescription", {
                store:
                  stores.find((store) => store.id === MAIN_STORE_ID)?.name ?? "",
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                save({
                  stores: stores.filter((store) => store.id !== toDelete?.id),
                })
              }
            >
              {t("deleteStoreConfirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
