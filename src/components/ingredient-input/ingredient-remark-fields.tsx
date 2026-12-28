import { useId } from "react";
import { PreparationInput } from "@/components/ingredient-input/preparation-input";
import { Input } from "@/components/ui/input";
import type { RecipeIngredient } from "@/types/recipe";

interface IngredientRemarkFieldsProps {
  ingredient: RecipeIngredient;
  disabled: boolean;
  onUpdate: (id: string, updates: Partial<RecipeIngredient>) => void;
  t: (key: string, values?: Record<string, string | number>) => string;
}

/** What to look for in the store, and how to prepare it in the kitchen. */
export function IngredientRemarkFields({
  ingredient,
  disabled,
  onUpdate,
  t,
}: IngredientRemarkFieldsProps) {
  const id = useId();
  return (
    <div className="grid grid-cols-2 gap-2">
      <div className="min-w-0 space-y-1">
        <label
          htmlFor={`${id}-purchase`}
          className="text-xs text-muted-foreground"
        >
          {t("purchaseLabel")}
        </label>
        <Input
          id={`${id}-purchase`}
          placeholder={t("purchasePlaceholder")}
          value={ingredient.purchase ?? ""}
          onChange={(e) => onUpdate(ingredient.id, { purchase: e.target.value })}
          disabled={disabled}
          className="h-9 text-sm placeholder:text-muted-foreground/60"
        />
      </div>
      <div className="min-w-0 space-y-1">
        <label
          htmlFor={`${id}-notes`}
          className="text-xs text-muted-foreground"
        >
          {t("notesLabel")}
        </label>
        <PreparationInput
          id={`${id}-notes`}
          value={ingredient.notes ?? ""}
          disabled={disabled}
          onChange={(notes) => onUpdate(ingredient.id, { notes })}
          t={t}
        />
      </div>
    </div>
  );
}
