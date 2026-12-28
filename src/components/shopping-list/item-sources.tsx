import { useTranslations } from "next-intl";
import type { ShoppingSource } from "@/lib/shopping-source";
import { getAmountLabel } from "@/lib/unit-label";

/** The recipes and sections an item is needed for, each with its own amount. */
export function ItemSources({ sources }: { sources: ShoppingSource[] }) {
  const t = useTranslations("shoppingList");
  const tUnits = useTranslations("units");

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium leading-none">{t("neededFor")}</h3>
      <ul className="divide-y rounded-md border text-sm">
        {sources.map(({ recipe, section, amount, unit }, index) => (
          <li key={index} className="flex justify-between gap-4 px-3 py-2">
            <span className="min-w-0 break-words">
              {recipe || t("unknownSource")}
              {section && (
                <span className="block text-muted-foreground">{section}</span>
              )}
            </span>
            <span className="shrink-0 whitespace-nowrap font-medium">
              {getAmountLabel(amount, unit, tUnits)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
