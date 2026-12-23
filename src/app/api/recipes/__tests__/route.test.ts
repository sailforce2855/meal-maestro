// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";

const { rows } = vi.hoisted(() => ({
  rows: Array.from({ length: 120 }, (_, index) => ({
    id: `recipe-${index}`,
    title: `Recipe ${index}`,
  })),
}));

vi.mock("@/db", () => {
  const query = Object.assign(Promise.resolve(rows), {
    limit: (count: number) => Promise.resolve(rows.slice(0, count)),
  });
  return {
    db: {
      select: () => ({
        from: () => ({ where: () => ({ orderBy: () => query }) }),
      }),
    },
  };
});
vi.mock("@/lib/auth-server", () => ({
  requireAuth: vi.fn().mockResolvedValue({ user: { id: "user-1" } }),
}));
vi.mock("@/lib/partnership-service", () => ({
  recipeAccessCondition: vi.fn().mockResolvedValue(undefined),
}));

import { GET } from "../route";

const countRecipes = async (search = "") => {
  const response = await GET(
    new NextRequest(`http://localhost/api/recipes${search}`)
  );
  return (await response.json()).recipes.length;
};

describe("GET /api/recipes", () => {
  it("returns every recipe by default", async () => {
    expect(await countRecipes()).toBe(120);
  });

  it("applies a limit only when a valid one is given", async () => {
    expect(await countRecipes("?limit=5")).toBe(5);
    expect(await countRecipes("?limit=abc")).toBe(120);
  });
});
