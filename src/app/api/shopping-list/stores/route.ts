import { NextRequest, NextResponse } from "next/server";
import type { z } from "zod";
import { requireAuth } from "@/lib/auth-server";
import {
  parseBody,
  ProductStoreBodySchema,
  StorePreferencesBodySchema,
} from "@/lib/request-schemas";
import {
  getStoreSettings,
  saveProductStore,
  saveStorePreferences,
} from "@/lib/store-settings-service";

function serverError(method: string, error: unknown) {
  console.error(`[${method} /api/shopping-list/stores]`, error);
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}

export async function GET() {
  const authResult = await requireAuth();
  if (authResult instanceof Response) return authResult;

  try {
    return NextResponse.json(await getStoreSettings(authResult.user.id));
  } catch (error) {
    return serverError("GET", error);
  }
}

async function save<T>(
  request: NextRequest,
  schema: z.ZodSchema<T>,
  write: (userId: string, body: T) => Promise<void>,
) {
  const authResult = await requireAuth();
  if (authResult instanceof Response) return authResult;

  const parsed = parseBody(schema, await request.json().catch(() => null));
  if (!parsed.success) return parsed.error;

  try {
    await write(authResult.user.id, parsed.data);
    return NextResponse.json({ success: true });
  } catch (error) {
    return serverError(request.method, error);
  }
}

/** Replaces the stores and the usual store of each category. */
export async function PUT(request: NextRequest) {
  return save(request, StorePreferencesBodySchema, saveStorePreferences);
}

/** Sets the store of one product. */
export async function PATCH(request: NextRequest) {
  return save(request, ProductStoreBodySchema, (userId, { name, store_id }) =>
    saveProductStore(userId, name, store_id),
  );
}
