import { Checkbox } from "@/components/ui/checkbox";
import type { IngredientDisplay } from "@/lib/ingredient-display";

interface IngredientRowProps {
  id: string;
  display: IngredientDisplay;
  /** Shows a checkbox when given. */
  selection?: { checked: boolean; onToggle: () => void };
  extra?: React.ReactNode;
}

export function IngredientRow({
  id,
  display,
  selection,
  extra,
}: IngredientRowProps) {
  const text = (
    <>
      {display.name}
      {display.notes && (
        <span className="text-muted-foreground">, {display.notes}</span>
      )}
    </>
  );

  if (!selection) {
    return (
      <div className="grid grid-cols-12 gap-3 items-start py-1">
        <div className="col-span-4 text-right">
          <span className="font-semibold text-sm">{display.amount}</span>
        </div>
        <div className="col-span-8">
          <span className="text-sm leading-relaxed">{text}</span>
          {extra}
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-12 gap-3 items-start py-1">
      <div className="col-span-1 flex justify-end pt-0.5">
        <Checkbox
          id={`ingredient-${id}`}
          checked={selection.checked}
          onCheckedChange={selection.onToggle}
        />
      </div>
      <div className="col-span-3 text-right">
        <span className="font-semibold text-sm">{display.amount}</span>
      </div>
      <div className="col-span-8">
        <label
          htmlFor={`ingredient-${id}`}
          className="text-sm leading-relaxed cursor-pointer"
        >
          {text}
        </label>
        {extra}
      </div>
    </div>
  );
}
