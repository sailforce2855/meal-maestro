// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FormTransformerService } from "@/components/recipe-edit/services/form-transformer";
import type { RecipeInput } from "@/types/recipe";

const { set } = vi.hoisted(() => ({ set: vi.fn() }));

vi.mock("@/db", () => ({ db: { update: () => ({ set }) } }));
vi.mock("@/lib/auth-server", () => ({
  requireAuth: vi.fn().mockResolvedValue({ user: { id: "user-1" } }),
}));
vi.mock("@/lib/partnership-service", () => ({
  recipeAccessCondition: vi.fn().mockResolvedValue(undefined),
}));

import { PUT } from "../route";

const put = (body: object) =>
  PUT(
    new NextRequest("http://localhost/api/recipes/r1", {
      method: "PUT",
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id: "r1" }) }
  );

describe("PUT /api/recipes/[id]", () => {
  beforeEach(() => {
    set.mockReset();
    set.mockReturnValue({
      where: () => ({ returning: () => Promise.resolve([{ id: "r1" }]) }),
    });
  });

  it("clears the cuisine when it was removed in the form", async () => {
    const payload = FormTransformerService.createUpdatePayload({
      title: "Zalm",
      category: "appetizer",
      cuisine: undefined,
    } as RecipeInput);
    expect((await put(payload)).status).toBe(200);
    expect(set).toHaveBeenCalledWith(expect.objectContaining({ cuisine: null }));
  });

  it("leaves the cuisine alone when it is not sent", async () => {
    expect((await put({ title: "Zalm" })).status).toBe(200);
    expect(set).toHaveBeenCalledWith({ title: "Zalm" });
  });
});
