import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { productStores, storePreferences } from "@/db/schema";
import { getProductKey } from "@/lib/shopping-merge";
import type { StorePreferences, StoreSettings } from "@/lib/shopping-stores";

/** The saved settings; `stores` is null until the user changes something. */
export async function getStoreSettings(
  userId: string,
): Promise<Omit<StoreSettings, "stores"> & { stores: StoreSettings["stores"] | null }> {
  const [[preferences], products] = await Promise.all([
    db.select().from(storePreferences).where(eq(storePreferences.userId, userId)),
    db.select().from(productStores).where(eq(productStores.userId, userId)),
  ]);

  return {
    stores: preferences?.stores ?? null,
    category_stores: preferences?.categoryStores ?? {},
    product_stores: Object.fromEntries(
      products.map(({ productKey, storeId }) => [productKey, storeId]),
    ),
  };
}

export async function saveStorePreferences(
  userId: string,
  { stores, category_stores: categoryStores }: StorePreferences,
): Promise<void> {
  await db
    .insert(storePreferences)
    .values({ userId, stores, categoryStores })
    .onConflictDoUpdate({
      target: storePreferences.userId,
      set: { stores, categoryStores },
    });
}

/** Remembers the store of a product; null makes it follow its category again. */
export async function saveProductStore(
  userId: string,
  name: string,
  storeId: string | null,
): Promise<void> {
  const productKey = getProductKey(name);
  if (storeId === null) {
    await db
      .delete(productStores)
      .where(
        and(
          eq(productStores.userId, userId),
          eq(productStores.productKey, productKey),
        ),
      );
    return;
  }
  await db
    .insert(productStores)
    .values({ userId, productKey, storeId })
    .onConflictDoUpdate({
      target: [productStores.userId, productStores.productKey],
      set: { storeId },
    });
}
