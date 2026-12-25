import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { menus } from "@/db/schema";
import { getPartnerUserIds } from "@/lib/partnership-service";
import type { Menu, MenuInput } from "@/types/menu";

type DbMenu = typeof menus.$inferSelect;

const toMenu = (row: DbMenu): Menu => ({
  id: row.id,
  name: row.name,
  event_date: row.eventDate,
  servings: row.servings,
  recipe_ids: row.recipeIds,
  created_at: row.createdAt.toISOString(),
  updated_at: row.updatedAt.toISOString(),
});

const accessCondition = async (userId: string) =>
  inArray(menus.userId, await getPartnerUserIds(userId));

export async function getMenus(userId: string): Promise<Menu[]> {
  const rows = await db
    .select()
    .from(menus)
    .where(await accessCondition(userId))
    .orderBy(desc(menus.createdAt));
  return rows.map(toMenu);
}

export async function createMenu(
  userId: string,
  input: MenuInput,
): Promise<Menu> {
  const [row] = await db
    .insert(menus)
    .values({
      userId,
      name: input.name,
      eventDate: input.event_date,
      servings: input.servings,
      recipeIds: input.recipe_ids,
    })
    .returning();
  return toMenu(row);
}

/** Returns null when the menu does not exist or belongs to someone else. */
export async function updateMenu(
  userId: string,
  id: string,
  updates: Partial<MenuInput>,
): Promise<Menu | null> {
  const [row] = await db
    .update(menus)
    .set({
      name: updates.name,
      eventDate: updates.event_date,
      servings: updates.servings,
      recipeIds: updates.recipe_ids,
    })
    .where(and(eq(menus.id, id), await accessCondition(userId)))
    .returning();
  return row ? toMenu(row) : null;
}

export async function deleteMenu(userId: string, id: string): Promise<boolean> {
  const rows = await db
    .delete(menus)
    .where(and(eq(menus.id, id), await accessCondition(userId)))
    .returning({ id: menus.id });
  return rows.length > 0;
}
