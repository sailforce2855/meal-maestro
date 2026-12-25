"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import { authenticatedFetch } from "@/lib/recipe-service";
import type { Menu, MenuInput } from "@/types/menu";

export const MENUS_KEY = ["menus"] as const;
const UPDATE_KEY = ["update-menu"] as const;

async function request<T>(url: string, method: string, body?: unknown): Promise<T> {
  const response = await authenticatedFetch(url, {
    method,
    ...(body !== undefined && {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload) {
    throw new Error(payload?.error ?? `Menu request failed: ${response.status}`);
  }
  return payload;
}

export function useMenusQuery() {
  const { user } = useAuth();
  return useQuery({
    queryKey: MENUS_KEY,
    queryFn: async () =>
      (await request<{ menus: Menu[] }>("/api/menus", "GET")).menus,
    enabled: !!user,
    staleTime: 60_000,
  });
}

export function useCreateMenuMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: MenuInput) =>
      (await request<{ menu: Menu }>("/api/menus", "POST", input)).menu,
    onSuccess: (menu) => {
      queryClient.setQueryData<Menu[]>(MENUS_KEY, (menus) =>
        menus ? [menu, ...menus] : menus,
      );
      return queryClient.invalidateQueries({ queryKey: MENUS_KEY });
    },
  });
}

/** Shows changes at once and saves them one by one, so quick clicks stay in order. */
export function useUpdateMenuMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: UPDATE_KEY,
    scope: { id: "update-menu" },
    mutationFn: ({ id, updates }: { id: string; updates: Partial<MenuInput> }) =>
      request<{ menu: Menu }>(`/api/menus/${id}`, "PATCH", updates),
    onMutate: async ({ id, updates }) => {
      await queryClient.cancelQueries({ queryKey: MENUS_KEY });
      queryClient.setQueryData<Menu[]>(MENUS_KEY, (menus) =>
        menus?.map((menu) => (menu.id === id ? { ...menu, ...updates } : menu)),
      );
    },
    onSettled: () => {
      if (queryClient.isMutating({ mutationKey: UPDATE_KEY }) === 1) {
        return queryClient.invalidateQueries({ queryKey: MENUS_KEY });
      }
    },
  });
}

export function useDeleteMenuMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => request(`/api/menus/${id}`, "DELETE"),
    onSuccess: (_result, id) => {
      queryClient.setQueryData<Menu[]>(MENUS_KEY, (menus) =>
        menus?.filter((menu) => menu.id !== id),
      );
    },
  });
}
