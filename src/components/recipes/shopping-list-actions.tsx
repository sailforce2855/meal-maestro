import { Loader2, ShoppingCart, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { useAddToShoppingList } from "./add-to-shopping-list";

type ShoppingListActionsProps = Pick<
  ReturnType<typeof useAddToShoppingList>,
  | "selectionMode"
  | "selectedCount"
  | "isLoading"
  | "enterSelectionMode"
  | "exitSelectionMode"
  | "handleAdd"
>;

export function ShoppingListActions({
  selectionMode,
  selectedCount,
  isLoading,
  enterSelectionMode,
  exitSelectionMode,
  handleAdd,
}: ShoppingListActionsProps) {
  const t = useTranslations("shoppingList");

  return (
    <div className="print:hidden flex justify-center mt-4">
      {selectionMode ? (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button
            variant="outline"
            onClick={exitSelectionMode}
            disabled={isLoading}
          >
            <X className="h-4 w-4 mr-1" />
            {t("cancel")}
          </Button>
          <Button onClick={handleAdd} disabled={isLoading || selectedCount === 0}>
            {isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <ShoppingCart className="mr-2 h-4 w-4" />
            )}
            {t("addItems", { count: selectedCount })}
          </Button>
        </div>
      ) : (
        <Button onClick={enterSelectionMode}>
          <ShoppingCart className="h-4 w-4 mr-2" />
          {t("addToList")}
        </Button>
      )}
    </div>
  );
}
