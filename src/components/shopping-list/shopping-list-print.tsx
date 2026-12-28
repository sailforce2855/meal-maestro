"use client";

import { ShoppingCart } from "lucide-react";
import { useTranslations } from "next-intl";
import { getShoppingDisplay } from "@/lib/shopping-merge";
import type { ShoppingGroup } from "@/lib/shopping-sort";
import { cn } from "@/lib/utils";
import styles from "./shopping-list-print.module.css";

/** About what fits on one A4 page below each other. */
const MAX_SINGLE_COLUMN_ROWS = 24;

interface ShoppingListPrintProps {
  title: string;
  groups: ShoppingGroup[];
}

/** The list on paper; invisible on screen. */
export function ShoppingListPrint({ title, groups }: ShoppingListPrintProps) {
  const t = useTranslations("shoppingList");
  const tUnits = useTranslations("units");
  const rows = groups.reduce(
    (sum, { heading, items }) => sum + items.length + (heading ? 1.5 : 0),
    0
  );

  return (
    <div className={styles.paper} data-testid="shopping-list-print" aria-hidden>
      <div className={styles.title}>
        <ShoppingCart />
        {title}
      </div>
      <div className={cn(rows > MAX_SINGLE_COLUMN_ROWS && styles.twoColumns)}>
        {groups.map(({ heading, items }, index) => (
          <div key={index} className={styles.group}>
            {heading &&
              ("store" in heading ? (
                <div className={styles.store}>{heading.store.name}</div>
              ) : (
                <div className={styles.category}>
                  {t(`categories.${heading.category}`)}
                </div>
              ))}
            {items.map(({ item }) => {
              const { amount, name, notes } = getShoppingDisplay(item, tUnits);
              return (
                <div key={item.id} className={styles.item}>
                  <span className={styles.box} />
                  <span>
                    {amount && <span className={styles.amount}>{amount}</span>}
                    {name}
                    {notes && `, ${notes}`}
                  </span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
