import { useState, type KeyboardEvent } from "react";
import { Input } from "@/components/ui/input";
import {
  applySuggestion,
  findAmount,
  suggestPreparations,
  tidyPreparation,
} from "@/lib/preparation";
import { cn } from "@/lib/utils";

interface PreparationInputProps {
  id: string;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
  t: (key: string, values?: Record<string, string | number>) => string;
}

/** Free text with suggestions, so the same preparation is always written the same. */
export function PreparationInput({
  id,
  value,
  disabled,
  onChange,
  t,
}: PreparationInputProps) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const suggestions = open ? suggestPreparations(value) : [];
  const amount = findAmount(value);
  const listId = `${id}-suggestions`;
  const hintId = `${id}-hint`;

  function close() {
    setOpen(false);
    setActive(-1);
  }

  function choose(suggestion: string) {
    onChange(applySuggestion(value, suggestion));
    close();
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (suggestions.length === 0) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      const count = suggestions.length;
      setActive(active < 0 && step < 0 ? count - 1 : (active + step + count) % count);
    } else if (event.key === "Enter" && active >= 0) {
      event.preventDefault();
      choose(suggestions[active]);
    } else if (event.key === "Escape") {
      event.stopPropagation();
      close();
    }
  }

  return (
    <div className="relative">
      <Input
        id={id}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={suggestions.length > 0}
        aria-controls={listId}
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        aria-describedby={amount ? hintId : undefined}
        autoComplete="off"
        placeholder={t("notesPlaceholder")}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onKeyDown={handleKeyDown}
        onBlur={() => {
          close();
          const tidy = tidyPreparation(value);
          if (tidy !== value) onChange(tidy);
        }}
        disabled={disabled}
        className="h-9 text-sm placeholder:text-muted-foreground/60"
      />
      {suggestions.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          aria-label={t("notesLabel")}
          className="absolute right-0 top-full z-20 w-max min-w-full max-w-64 mt-1 rounded-md border bg-popover p-1 text-sm text-popover-foreground shadow-md"
        >
          {suggestions.map((suggestion, index) => (
            <li
              key={suggestion}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              // Keeps the focus in the field, so it does not close before the click
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(suggestion)}
              className={cn(
                "cursor-pointer rounded-sm px-2 py-2 hover:bg-accent hover:text-accent-foreground",
                index === active && "bg-accent text-accent-foreground"
              )}
            >
              {suggestion}
            </li>
          ))}
        </ul>
      )}
      {amount && (
        <p id={hintId} className="mt-1 text-xs text-muted-foreground">
          {t("amountHint")}
          {amount.metric !== null && (
            <> {t("spoonHint", { amount: String(amount.metric).replace(".", ",") })}</>
          )}
        </p>
      )}
    </div>
  );
}
