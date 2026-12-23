import type { ReactNode } from "react";
import { act, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  recipeKeys,
  useRecipeNutritionMutation,
} from "@/lib/hooks/use-recipes-query";

vi.mock("@/lib/auth-context", () => ({ useAuth: () => ({ user: null }) }));

const nutrition = { perPortion: { calories: 777 }, meta: { source: "ai" } };
const request = { id: "r1", locale: "nl", forceRefresh: true };

describe("useRecipeNutritionMutation", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient();
    queryClient.setQueryData(recipeKeys.detail("r1"), { id: "r1" });
    queryClient.setQueryData(recipeKeys.list(), {
      recipes: [{ id: "r1" }, { id: "r2" }],
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  const setup = (status: number, body: unknown) => {
    const fetchMock = vi.fn(async () => Response.json(body, { status }));
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(() => useRecipeNutritionMutation(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      ),
    });
    return { fetchMock, mutate: () => result.current.mutateAsync(request) };
  };

  it("shows new values on the recipe and in the list without a reload", async () => {
    const { fetchMock, mutate } = setup(200, { nutrition, cacheHit: false });
    await act(async () => {
      expect(await mutate()).toEqual({ nutrition, cacheHit: false });
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/recipes/r1/nutrition",
      expect.objectContaining({
        body: JSON.stringify({ locale: "nl", forceRefresh: true }),
      })
    );
    expect(queryClient.getQueryData(recipeKeys.detail("r1"))).toEqual({
      id: "r1",
      nutrition,
    });
    expect(queryClient.getQueryData(recipeKeys.list())).toEqual({
      recipes: [{ id: "r1", nutrition }, { id: "r2" }],
    });
  });

  it("fails and keeps the old values when the server cannot estimate", async () => {
    const { mutate } = setup(500, { error: "nope" });
    await act(async () => {
      await expect(mutate()).rejects.toThrow("nope");
    });
    expect(queryClient.getQueryData(recipeKeys.detail("r1"))).toEqual({
      id: "r1",
    });
  });
});
