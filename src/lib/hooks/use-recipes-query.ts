import {
  useQuery,
  useMutation,
  useQueryClient,
  type QueryClient,
  type UseQueryResult,
} from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import { recipeService } from "@/lib/recipe-service";
import type {
  Recipe,
  RecipeInput,
  RecipeNutrition,
  RecipeSearchParams,
  RecipesResponse,
} from "@/types/recipe";

export const recipeKeys = {
  all: ["recipes"] as const,
  list: (params?: RecipeSearchParams) =>
    params ? ["recipes", params] : ["recipes"],
  detail: (id: string) => ["recipe", id] as const,
};

export function useRecipesQuery(
  params?: RecipeSearchParams,
): UseQueryResult<RecipesResponse> {
  const { user } = useAuth();
  return useQuery({
    queryKey: recipeKeys.list(params),
    queryFn: () => recipeService.getUserRecipes(params),
    enabled: !!user,
    staleTime: 2 * 60 * 1000,
  });
}

export function useRecipeQuery(id: string): UseQueryResult<Recipe> {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: recipeKeys.detail(id),
    queryFn: () => recipeService.getRecipe(id),
    enabled: !!user && !!id,
    initialData: () => {
      const listData = queryClient.getQueryData<RecipesResponse>(
        recipeKeys.list(),
      );
      return listData?.recipes.find((r) => r.id === id);
    },
    initialDataUpdatedAt: () =>
      queryClient.getQueryState(recipeKeys.list())?.dataUpdatedAt,
  });
}

export function useCreateRecipeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<RecipeInput, "id">) =>
      recipeService.createRecipe(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: recipeKeys.all });
    },
  });
}

export function useUpdateRecipeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: Partial<RecipeInput>;
    }) => recipeService.updateRecipe(id, data),
    onSuccess: (result) => {
      queryClient.setQueryData(recipeKeys.detail(result.recipe.id), result.recipe);
      queryClient.invalidateQueries({ queryKey: recipeKeys.all });
    },
  });
}

interface NutritionResult {
  nutrition: RecipeNutrition;
  cacheHit: boolean;
}

/** Estimates and stores the nutrition of a recipe, and shows it everywhere. */
export function useRecipeNutritionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      locale,
      forceRefresh,
    }: {
      id: string;
      locale: string;
      forceRefresh: boolean;
    }): Promise<NutritionResult> => {
      const response = await fetch(`/api/recipes/${id}/nutrition`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale, forceRefresh }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.nutrition) {
        throw new Error(
          payload?.error ?? `Nutrition request failed: ${response.status}`,
        );
      }
      return {
        nutrition: payload.nutrition,
        cacheHit: Boolean(payload.cacheHit),
      };
    },
    onSuccess: ({ nutrition }, { id }) => {
      queryClient.setQueryData<Recipe>(
        recipeKeys.detail(id),
        (old) => old && { ...old, nutrition },
      );
      queryClient.setQueryData<RecipesResponse>(
        recipeKeys.list(),
        (old) =>
          old && {
            ...old,
            recipes: old.recipes.map((recipe) =>
              recipe.id === id ? { ...recipe, nutrition } : recipe,
            ),
          },
      );
    },
  });
}

function setFavoriteInCache(
  queryClient: QueryClient,
  id: string,
  isFavorite: boolean,
) {
  queryClient.setQueryData<Recipe>(
    recipeKeys.detail(id),
    (old) => old && { ...old, is_favorite: isFavorite },
  );
  queryClient.setQueriesData<RecipesResponse>(
    { queryKey: recipeKeys.all },
    (old) =>
      old && {
        ...old,
        recipes: old.recipes.map((recipe) =>
          recipe.id === id ? { ...recipe, is_favorite: isFavorite } : recipe,
        ),
      },
  );
}

/** Shows the heart right away and puts it back when saving fails. */
export function useFavoriteMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isFavorite }: { id: string; isFavorite: boolean }) =>
      recipeService.setFavorite(id, isFavorite),
    onMutate: async ({ id, isFavorite }) => {
      setFavoriteInCache(queryClient, id, isFavorite);
      // A list that is still loading could bring back the old heart
      await Promise.all([
        queryClient.cancelQueries({ queryKey: recipeKeys.detail(id) }),
        queryClient.cancelQueries({ queryKey: recipeKeys.all }),
      ]);
    },
    onError: (_error, { id, isFavorite }) =>
      setFavoriteInCache(queryClient, id, !isFavorite),
  });
}

export function useDeleteRecipeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => recipeService.deleteRecipe(id),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: recipeKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: recipeKeys.all });
    },
  });
}

export function useDeleteRecipesMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) => recipeService.deleteRecipes(ids),
    onSuccess: (result) => {
      result.deletedIds.forEach((id) =>
        queryClient.removeQueries({ queryKey: recipeKeys.detail(id) }),
      );
      queryClient.invalidateQueries({ queryKey: recipeKeys.all });
    },
  });
}

export function useMarkRecipesAsEatenMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ ids, date }: { ids: string[]; date?: Date }) =>
      recipeService.markRecipesAsEaten(ids, date),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: recipeKeys.all });
    },
  });
}
