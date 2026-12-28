// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const service = vi.hoisted(() => ({
  getCategoryChoices: vi.fn(),
  saveCategoryChoice: vi.fn(),
}));
const { requireAuth } = vi.hoisted(() => ({ requireAuth: vi.fn() }));
vi.mock("@/lib/category-choice-service", () => service);
vi.mock("@/lib/auth-server", () => ({ requireAuth }));

import { GET, PUT } from "../categories/route";

const put = (body: unknown) =>
  PUT(
    new NextRequest("http://localhost/api/shopping-list/categories", {
      method: "PUT",
      body: JSON.stringify(body),
    }),
  );

describe("shopping categories API", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    requireAuth.mockResolvedValue({ user: { id: "user-1" } });
  });

  it("requires a session", async () => {
    requireAuth.mockImplementation(async () => new Response(null, { status: 401 }));
    expect((await GET()).status).toBe(401);
    expect((await put({ name: "ui", category: "fruit" })).status).toBe(401);
    expect(service.saveCategoryChoice).not.toHaveBeenCalled();
  });

  it("returns and saves the choices of the user", async () => {
    service.getCategoryChoices.mockResolvedValue({ ui: "fruit" });
    expect(await (await GET()).json()).toEqual({ categories: { ui: "fruit" } });
    expect((await put({ name: " uien ", category: "fruit" })).status).toBe(200);
    expect(service.saveCategoryChoice).toHaveBeenCalledWith("user-1", "uien", "fruit");
  });

  it("rejects unknown categories and empty names", async () => {
    expect((await put({ name: "ui", category: "toys" })).status).toBe(400);
    expect((await put({ name: " ", category: "fruit" })).status).toBe(400);
    expect(service.saveCategoryChoice).not.toHaveBeenCalled();
  });
});
