// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { set, returning, requireAuth } = vi.hoisted(() => ({
  set: vi.fn(),
  returning: vi.fn(),
  requireAuth: vi.fn(),
}));

vi.mock("@/db", () => ({ db: { update: () => ({ set }) } }));
vi.mock("@/lib/auth-server", () => ({ requireAuth }));
vi.mock("@/lib/partnership-service", () => ({
  recipeAccessCondition: vi.fn().mockResolvedValue(undefined),
}));

import { PUT } from "../route";

const put = (body: unknown) =>
  PUT(
    new NextRequest("http://localhost/api/recipes/r1/favorite", {
      method: "PUT",
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id: "r1" }) }
  );

describe("PUT /api/recipes/[id]/favorite", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireAuth.mockResolvedValue({ user: { id: "user-1" } });
    set.mockReturnValue({ where: () => ({ returning }) });
    returning.mockResolvedValue([{ isFavorite: true }]);
  });

  it("stores the favorite and keeps the change date of the recipe", async () => {
    const response = await put({ is_favorite: true });
    expect(await response.json()).toEqual({ is_favorite: true });
    const values = set.mock.calls[0][0];
    expect(values.isFavorite).toBe(true);
    expect(values.updatedAt).toBeDefined();
    expect(values.updatedAt).not.toBeInstanceOf(Date);
  });

  it.each([{}, { is_favorite: "yes" }, null])("rejects %j", async (body) => {
    expect((await put(body)).status).toBe(400);
    expect(set).not.toHaveBeenCalled();
  });

  it("reports a recipe that is not available to the user", async () => {
    returning.mockResolvedValue([]);
    expect((await put({ is_favorite: true })).status).toBe(404);
  });

  it("requires a session", async () => {
    requireAuth.mockResolvedValue(new Response(null, { status: 401 }));
    expect((await put({ is_favorite: true })).status).toBe(401);
    expect(set).not.toHaveBeenCalled();
  });
});
