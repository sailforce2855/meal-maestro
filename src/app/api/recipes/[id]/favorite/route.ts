import { NextRequest, NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { recipes } from "@/db/schema";
import { requireAuth } from "@/lib/auth-server";
import { recipeAccessCondition } from "@/lib/partnership-service";
import { FavoriteBodySchema, parseBody } from "@/lib/request-schemas";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const authResult = await requireAuth();
  if (authResult instanceof Response) return authResult;

  try {
    const { id } = await params;
    const parsed = parseBody(
      FavoriteBodySchema,
      await request.json().catch(() => null),
    );
    if (!parsed.success) return parsed.error;

    const [recipe] = await db
      .update(recipes)
      .set({
        isFavorite: parsed.data.is_favorite,
        // The recipe itself does not change: a new date would clear the
        // progress in the cooking view
        updatedAt: sql`${recipes.updatedAt}`,
      })
      .where(
        and(eq(recipes.id, id), await recipeAccessCondition(authResult.user.id)),
      )
      .returning({ isFavorite: recipes.isFavorite });

    if (!recipe) {
      return NextResponse.json({ error: "Recipe not found" }, { status: 404 });
    }
    return NextResponse.json({ is_favorite: recipe.isFavorite });
  } catch (error) {
    console.error("Failed to update favorite:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
