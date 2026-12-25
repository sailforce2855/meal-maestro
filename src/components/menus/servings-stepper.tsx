"use client";

import { Minus, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { MAX_MENU_SERVINGS } from "@/lib/menu-utils";

interface ServingsStepperProps {
  value: number;
  onChange: (servings: number) => void;
}

export function ServingsStepper({ value, onChange }: ServingsStepperProps) {
  const t = useTranslations("menus");
  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={() => onChange(value - 1)}
        disabled={value <= 1}
        aria-label={t("fewer")}
      >
        <Minus className="h-4 w-4" />
      </Button>
      <span className="min-w-24 text-center font-medium" aria-live="polite">
        {t("people", { count: value })}
      </span>
      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={() => onChange(value + 1)}
        disabled={value >= MAX_MENU_SERVINGS}
        aria-label={t("more")}
      >
        <Plus className="h-4 w-4" />
      </Button>
    </div>
  );
}
