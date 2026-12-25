"use client";

import { useId, useState } from "react";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DEFAULT_MENU_SERVINGS } from "@/lib/menu-utils";
import type { MenuDetails } from "@/types/menu";
import { ServingsStepper } from "./servings-stepper";

interface MenuFormProps {
  initial?: MenuDetails;
  submitLabel: string;
  dishes?: string[];
  saving?: boolean;
  onSubmit: (details: MenuDetails) => void;
}

interface MenuFormDialogProps extends MenuFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
}

export function MenuFormDialog({
  open,
  onOpenChange,
  title,
  description,
  ...form
}: MenuFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <MenuForm {...form} onCancel={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

// Mounted with the dialog, so every opening starts with fresh values
function MenuForm({
  initial,
  submitLabel,
  dishes,
  saving = false,
  onSubmit,
  onCancel,
}: MenuFormProps & { onCancel: () => void }) {
  const t = useTranslations("menus");
  const id = useId();
  const [name, setName] = useState(initial?.name ?? "");
  const [date, setDate] = useState(initial?.event_date ?? "");
  const [servings, setServings] = useState(
    initial?.servings ?? DEFAULT_MENU_SERVINGS
  );

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit({ name: name.trim(), event_date: date || null, servings });
      }}
    >
      {dishes && (
        <ol className="max-h-40 list-decimal space-y-1 overflow-y-auto rounded-md bg-muted py-3 pl-9 pr-3 text-sm">
          {dishes.map((dish, index) => (
            <li key={index}>{dish}</li>
          ))}
        </ol>
      )}
      <div className="space-y-2">
        <Label htmlFor={`${id}-name`}>{t("name")}</Label>
        <Input
          id={`${id}-name`}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={t("namePlaceholder")}
          maxLength={120}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${id}-date`}>{t("date")}</Label>
        <Input
          id={`${id}-date`}
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label asChild>
          <span>{t("servings")}</span>
        </Label>
        <ServingsStepper value={servings} onChange={setServings} />
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          {t("cancel")}
        </Button>
        <Button type="submit" disabled={saving || !name.trim()}>
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}
