// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const service = vi.hoisted(() => ({
  getMenus: vi.fn(),
  createMenu: vi.fn(),
  updateMenu: vi.fn(),
  deleteMenu: vi.fn(),
}));
const { requireAuth } = vi.hoisted(() => ({ requireAuth: vi.fn() }));

vi.mock("@/lib/menu-service", () => service);
vi.mock("@/lib/auth-server", () => ({ requireAuth }));

import { GET, POST } from "../route";
import { DELETE, PATCH } from "../[id]/route";

const recipeId = "11111111-1111-4111-8111-111111111111";
const menuId = "22222222-2222-4222-8222-222222222222";
const valid = {
  name: " Kerst ",
  event_date: "2026-12-25",
  servings: 6,
  recipe_ids: [recipeId, recipeId],
};
const request = (method: string, body?: unknown) =>
  new NextRequest("http://localhost/api/menus", {
    method,
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });
const context = (id = menuId) => ({ params: Promise.resolve({ id }) });

describe("menus API", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    requireAuth.mockResolvedValue({ user: { id: "user-1" } });
  });

  it("requires a session everywhere", async () => {
    requireAuth.mockImplementation(async () => new Response(null, { status: 401 }));
    const responses = await Promise.all([
      GET(),
      POST(request("POST", valid)),
      PATCH(request("PATCH", { servings: 2 }), context()),
      DELETE(request("DELETE"), context()),
    ]);
    expect(responses.map((r) => r.status)).toEqual([401, 401, 401, 401]);
    Object.values(service).forEach((fn) => expect(fn).not.toHaveBeenCalled());
  });

  it("saves a menu with a trimmed name and without duplicate dishes", async () => {
    service.createMenu.mockResolvedValue({ id: menuId });
    const response = await POST(request("POST", valid));
    expect(response.status).toBe(201);
    expect(service.createMenu).toHaveBeenCalledWith("user-1", {
      ...valid,
      name: "Kerst",
      recipe_ids: [recipeId],
    });
  });

  it.each([
    { name: "  " },
    { event_date: "2026-02-31" },
    { servings: 0 },
    { servings: 101 },
    { recipe_ids: ["nope"] },
  ])("rejects invalid input %j", async (change) => {
    const response = await POST(request("POST", { ...valid, ...change }));
    expect(response.status).toBe(400);
    expect(service.createMenu).not.toHaveBeenCalled();
  });

  it("updates only the given fields", async () => {
    service.updateMenu.mockResolvedValue({ id: menuId });
    const response = await PATCH(request("PATCH", { servings: 8 }), context());
    expect(response.status).toBe(200);
    expect(service.updateMenu).toHaveBeenCalledWith("user-1", menuId, { servings: 8 });
    expect((await PATCH(request("PATCH", {}), context())).status).toBe(400);
  });

  it("answers 404 for menus that are missing or belong to someone else", async () => {
    service.updateMenu.mockResolvedValue(null);
    service.deleteMenu.mockResolvedValue(false);
    expect((await PATCH(request("PATCH", { servings: 8 }), context())).status).toBe(404);
    expect((await DELETE(request("DELETE"), context())).status).toBe(404);
    expect((await DELETE(request("DELETE"), context("x"))).status).toBe(404);
  });
});
