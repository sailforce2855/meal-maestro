import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-server";
import { createMenu, getMenus } from "@/lib/menu-service";
import { MenuBodySchema, parseBody } from "@/lib/request-schemas";

export async function GET() {
  const authResult = await requireAuth();
  if (authResult instanceof Response) return authResult;

  try {
    return NextResponse.json({ menus: await getMenus(authResult.user.id) });
  } catch (error) {
    console.error("[GET /api/menus]", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const authResult = await requireAuth();
  if (authResult instanceof Response) return authResult;

  const parsed = parseBody(
    MenuBodySchema,
    await request.json().catch(() => null),
  );
  if (!parsed.success) return parsed.error;

  try {
    const menu = await createMenu(authResult.user.id, parsed.data);
    return NextResponse.json({ menu }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/menus]", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
