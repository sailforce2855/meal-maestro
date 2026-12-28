"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import { authenticatedFetch } from "@/lib/recipe-service";
import type {
  CategoryChoices,
  ShoppingCategory,
} from "@/lib/shopping-category";
import { getProductKey } from "@/lib/shopping-merge";

const URL = "/api/shopping-list/categories";
const CHOICES_KEY = ["shopping-categories"] as const;

/** Categories the user changed; without them the automatic ones still work. */
export function useCategoryChoicesQuery() {
  const { user } = useAuth();
  return useQuery({
    queryKey: CHOICES_KEY,
    queryFn: async (): Promise<CategoryChoices> => {
      const response = await authenticatedFetch(URL);
      if (!response.ok) throw new Error("Failed to fetch categories");
      return (await response.json()).categories;
    },
    enabled: !!user,
    staleTime: 60_000,
    retry: false,
  });
}

export function useSetCategoryMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    scope: { id: "set-shopping-category" },
    mutationFn: async (choice: { name: string; category: ShoppingCategory }) => {
      const response = await authenticatedFetch(URL, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(choice),
      });
      if (!response.ok) throw new Error("Failed to save category");
    },
    onMutate: async ({ name, category }) => {
      await queryClient.cancelQueries({ queryKey: CHOICES_KEY });
      const previous = queryClient.getQueryData<CategoryChoices>(CHOICES_KEY);
      queryClient.setQueryData<CategoryChoices>(CHOICES_KEY, {
        ...previous,
        [getProductKey(name)]: category,
      });
      return { previous };
    },
    onError: (_error, _choice, context) => {
      queryClient.setQueryData(CHOICES_KEY, context?.previous ?? {});
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: CHOICES_KEY }),
  });
}
