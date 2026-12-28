import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-server";
import {
  CategoryChoiceBodySchema,
  parseBody,
} from "@/lib/request-schemas";
import {
  getCategoryChoices,
  saveCategoryChoice,
} from "@/lib/category-choice-service";

export async function GET() {
  const authResult = await requireAuth();
  if (authResult instanceof Response) return authResult;

  try {
    const categories = await getCategoryChoices(authResult.user.id);
    return NextResponse.json({ categories });
  } catch (error) {
    console.error("[GET /api/shopping-list/categories]", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const authResult = await requireAuth();
  if (authResult instanceof Response) return authResult;

  const parsed = parseBody(
    CategoryChoiceBodySchema,
    await request.json().catch(() => null),
  );
  if (!parsed.success) return parsed.error;

  try {
    const { name, category } = parsed.data;
    await saveCategoryChoice(authResult.user.id, name, category);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[PUT /api/shopping-list/categories]", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
