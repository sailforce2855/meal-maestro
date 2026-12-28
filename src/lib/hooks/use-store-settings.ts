"use client";

import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useAuth } from "@/lib/auth-context";
import { authenticatedFetch } from "@/lib/recipe-service";
import { getProductKey } from "@/lib/shopping-merge";
import {
  DEFAULT_STORE_IDS,
  type StorePreferences,
  type StoreSettings,
} from "@/lib/shopping-stores";

const URL = "/api/shopping-list/stores";
const SETTINGS_KEY = ["store-settings"] as const;
const SAVE_KEY = ["save-store-settings"] as const;

type SavedSettings = Omit<StoreSettings, "stores"> & {
  stores: StoreSettings["stores"] | null;
};

const NO_SETTINGS: SavedSettings = {
  stores: null,
  category_stores: {},
  product_stores: {},
};

/** The stores of the user, or the default ones; those also work when loading fails. */
export function useStoreSettings(): StoreSettings {
  const { user } = useAuth();
  const t = useTranslations("shoppingList.defaultStores");
  const { data = NO_SETTINGS } = useQuery({
    queryKey: SETTINGS_KEY,
    queryFn: async (): Promise<SavedSettings> => {
      const response = await authenticatedFetch(URL);
      if (!response.ok) throw new Error("Failed to fetch stores");
      return response.json();
    },
    enabled: !!user,
    staleTime: 60_000,
    retry: false,
  });

  return useMemo(
    () => ({
      ...data,
      stores: data.stores ?? DEFAULT_STORE_IDS.map((id) => ({ id, name: t(id) })),
    }),
    [data, t]
  );
}

/** Shows a change at once and saves changes one by one, so they stay in order. */
function useSaveSettings<T>(
  method: "PUT" | "PATCH",
  apply: (settings: SavedSettings, change: T) => SavedSettings
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: SAVE_KEY,
    scope: { id: "save-store-settings" },
    mutationFn: async (change: T) => {
      const response = await authenticatedFetch(URL, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(change),
      });
      if (!response.ok) throw new Error("Failed to save stores");
    },
    onMutate: async (change) => {
      await queryClient.cancelQueries({ queryKey: SETTINGS_KEY });
      const previous = queryClient.getQueryData<SavedSettings>(SETTINGS_KEY);
      queryClient.setQueryData(
        SETTINGS_KEY,
        apply(previous ?? NO_SETTINGS, change)
      );
      return { previous };
    },
    onError: (_error, _change, context) => {
      queryClient.setQueryData(SETTINGS_KEY, context?.previous ?? NO_SETTINGS);
    },
    onSettled: () => {
      // A later change is still on its way; refetching now would undo it on screen
      if (queryClient.isMutating({ mutationKey: SAVE_KEY }) > 1) return;
      return queryClient.invalidateQueries({ queryKey: SETTINGS_KEY });
    },
  });
}

export const useSaveStorePreferences = () =>
  useSaveSettings<StorePreferences>("PUT", (settings, change) => ({
    ...settings,
    ...change,
  }));

export const useSetProductStore = () =>
  useSaveSettings<{ name: string; store_id: string | null }>(
    "PATCH",
    (settings, { name, store_id }) => {
      const product_stores = { ...settings.product_stores };
      const key = getProductKey(name);
      if (store_id === null) delete product_stores[key];
      else product_stores[key] = store_id;
      return { ...settings, product_stores };
    }
  );
