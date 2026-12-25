// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { state, deleteRecipeImage } = vi.hoisted(() => ({
  state: {
    deleted: [] as { id: string; imageUrl: string | null; userId: string }[],
  },
  deleteRecipeImage: vi.fn(),
}));

vi.mock("@/db", () => ({
  db: {
    delete: () => ({
      where: () => ({ returning: () => Promise.resolve(state.deleted) }),
    }),
  },
}));
vi.mock("@/lib/auth-server", () => ({
  requireAuth: vi.fn().mockResolvedValue({ user: { id: "user-1" } }),
}));
vi.mock("@/lib/partnership-service", () => ({
  recipeAccessCondition: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("@/lib/image-service", () => ({
  ImageService: class {
    deleteRecipeImage = deleteRecipeImage;
  },
}));

import { DELETE } from "../route";

const ids = [
  "11111111-1111-4111-8111-111111111111",
  "22222222-2222-4222-8222-222222222222",
];

const bulkDelete = () =>
  DELETE(
    new NextRequest("http://localhost/api/recipes", {
      method: "DELETE",
      body: JSON.stringify({ ids }),
    }),
  );

describe("DELETE /api/recipes", () => {
  beforeEach(() => {
    deleteRecipeImage.mockReset().mockResolvedValue({ success: true });
    state.deleted = [
      { id: ids[0], imageUrl: "https://img.test/a.webp", userId: "owner-1" },
      { id: ids[1], imageUrl: null, userId: "owner-1" },
    ];
  });

  it("removes the stored image of every deleted recipe that has one", async () => {
    const response = await bulkDelete();

    expect(await response.json()).toEqual({
      success: true,
      deletedCount: 2,
      deletedIds: ids,
    });
    expect(deleteRecipeImage.mock.calls).toEqual([
      ["https://img.test/a.webp", "owner-1"],
    ]);
  });

  it("leaves images alone when no recipe was deleted", async () => {
    state.deleted = [];
    await bulkDelete();
    expect(deleteRecipeImage).not.toHaveBeenCalled();
  });

  it("still succeeds when image storage fails", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    deleteRecipeImage.mockRejectedValue(new Error("storage down"));

    const response = await bulkDelete();

    expect(response.status).toBe(200);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});
