export interface MenuDetails {
  name: string;
  /** Calendar date as YYYY-MM-DD, without a time zone. */
  event_date: string | null;
  servings: number;
}

export interface MenuInput extends MenuDetails {
  /** In serving order. */
  recipe_ids: string[];
}

export interface Menu extends MenuInput {
  id: string;
  created_at: string;
  updated_at: string;
}
