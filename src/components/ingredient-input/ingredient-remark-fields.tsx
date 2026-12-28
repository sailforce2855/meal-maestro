import { useId } from "react";
import { Input } from "@/components/ui/input";
import type { RecipeIngredient } from "@/types/recipe";

interface IngredientRemarkFieldsProps {
  ingredient: RecipeIngredient;
  disabled: boolean;
  onUpdate: (id: string, updates: Partial<RecipeIngredient>) => void;
  t: (key: string) => string;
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
      {(["purchase", "notes"] as const).map((field) => (
        <div key={field} className="min-w-0 space-y-1">
          <label
            htmlFor={`${id}-${field}`}
            className="text-xs text-muted-foreground"
          >
            {t(`${field}Label`)}
          </label>
          <Input
            id={`${id}-${field}`}
            placeholder={t(`${field}Placeholder`)}
            value={ingredient[field] ?? ""}
            onChange={(e) => onUpdate(ingredient.id, { [field]: e.target.value })}
            disabled={disabled}
            className="h-9 text-sm placeholder:text-muted-foreground/60"
          />
        </div>
      ))}
    </div>
  );
}
