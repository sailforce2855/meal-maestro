"use client";

import { Printer, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface ListActionsProps {
  canPrint: boolean;
  /** Name of the only visible store; clearing also affects the others. */
  storeName?: string;
  onClearAll: () => void;
  disabled?: boolean;
}

/** Print and clear; only icons on a phone, to fit next to the title. */
export function ListActions({
  canPrint,
  storeName,
  onClearAll,
  disabled,
}: ListActionsProps) {
  const t = useTranslations("shoppingList");
  return (
    <div className="flex items-center gap-2">
      <Button
        variant="outline"
        size="sm"
        onClick={() => window.print()}
        disabled={!canPrint}
        aria-label={t("print")}
      >
        <Printer />
        <span className="hidden sm:inline">{t("print")}</span>
      </Button>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            disabled={disabled}
            aria-label={t("clearAll")}
          >
            <Trash2 />
            <span className="hidden sm:inline">{t("clearAll")}</span>
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("clearAllTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {storeName && `${t("clearAllStores", { store: storeName })} `}
              {t("clearAllDescription")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={onClearAll}>
              {t("clearAll")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
