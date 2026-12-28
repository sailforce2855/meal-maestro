import { eq } from "drizzle-orm";
import { db } from "@/db";
import { productCategories } from "@/db/schema";
import {
  isShoppingCategory,
  type CategoryChoices,
  type ShoppingCategory,
} from "@/lib/shopping-category";
import { getProductKey } from "@/lib/shopping-merge";

export async function getCategoryChoices(
  userId: string,
): Promise<CategoryChoices> {
  const rows = await db
    .select()
    .from(productCategories)
    .where(eq(productCategories.userId, userId));

  const choices: CategoryChoices = {};
  for (const { productKey, category } of rows) {
    if (isShoppingCategory(category)) choices[productKey] = category;
  }
  return choices;
}

/** Remembers the category for this product, also for later shopping lists. */
export async function saveCategoryChoice(
  userId: string,
  name: string,
  category: ShoppingCategory,
): Promise<void> {
  await db
    .insert(productCategories)
    .values({ userId, productKey: getProductKey(name), category })
    .onConflictDoUpdate({
      target: [productCategories.userId, productCategories.productKey],
      set: { category },
    });
}
