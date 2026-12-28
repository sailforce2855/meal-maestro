// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const service = vi.hoisted(() => ({
  getStoreSettings: vi.fn(),
  saveStorePreferences: vi.fn(),
  saveProductStore: vi.fn(),
}));
const { requireAuth } = vi.hoisted(() => ({ requireAuth: vi.fn() }));
vi.mock("@/lib/store-settings-service", () => service);
vi.mock("@/lib/auth-server", () => ({ requireAuth }));

import { GET, PATCH, PUT } from "../stores/route";

const request = (method: string, body: unknown) =>
  new NextRequest("http://localhost/api/shopping-list/stores", {
    method,
    body: JSON.stringify(body),
  });
const main = { id: "supermarket", name: "Supermarkt" };
const valid = { stores: [main], category_stores: { fish: "supermarket" } };

describe("stores API", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    requireAuth.mockResolvedValue({ user: { id: "user-1" } });
  });

  it("requires a session everywhere", async () => {
    requireAuth.mockImplementation(async () => new Response(null, { status: 401 }));
    const responses = await Promise.all([
      GET(),
      PUT(request("PUT", valid)),
      PATCH(request("PATCH", { name: "ui", store_id: null })),
    ]);
    expect(responses.map((r) => r.status)).toEqual([401, 401, 401]);
    Object.values(service).forEach((fn) => expect(fn).not.toHaveBeenCalled());
  });

  it("saves the stores and the store of a product", async () => {
    expect((await PUT(request("PUT", valid))).status).toBe(200);
    expect(service.saveStorePreferences).toHaveBeenCalledWith("user-1", valid);
    expect((await PATCH(request("PATCH", { name: "ui", store_id: "x" }))).status).toBe(200);
    expect(service.saveProductStore).toHaveBeenCalledWith("user-1", "ui", "x");
  });

  it("rejects a list without the main store, with doubles or unknown categories", async () => {
    const bodies = [
      { ...valid, stores: [{ id: "x", name: "X" }] },
      { ...valid, stores: [main, main] },
      { ...valid, stores: [{ ...main, name: " " }] },
      { ...valid, category_stores: { toys: "supermarket" } },
    ];
    for (const body of bodies) {
      expect((await PUT(request("PUT", body))).status).toBe(400);
    }
    expect(service.saveStorePreferences).not.toHaveBeenCalled();
  });
});
