import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth-server";
import { deleteMenu, updateMenu } from "@/lib/menu-service";
import { MenuPatchBodySchema, parseBody } from "@/lib/request-schemas";

type RouteContext = { params: Promise<{ id: string }> };

const notFound = () =>
  NextResponse.json({ error: "Menu not found" }, { status: 404 });

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const authResult = await requireAuth();
  if (authResult instanceof Response) return authResult;

  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return notFound();

  const parsed = parseBody(
    MenuPatchBodySchema,
    await request.json().catch(() => null),
  );
  if (!parsed.success) return parsed.error;

  try {
    const menu = await updateMenu(authResult.user.id, id, parsed.data);
    return menu ? NextResponse.json({ menu }) : notFound();
  } catch (error) {
    console.error("[PATCH /api/menus/:id]", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  const authResult = await requireAuth();
  if (authResult instanceof Response) return authResult;

  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return notFound();

  try {
    return (await deleteMenu(authResult.user.id, id))
      ? NextResponse.json({ success: true })
      : notFound();
  } catch (error) {
    console.error("[DELETE /api/menus/:id]", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
