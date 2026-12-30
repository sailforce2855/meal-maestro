import {
  MAX_PAIRING_WINE_LENGTH,
  MAX_REFERENCE_LENGTH,
  MAX_UTENSIL_ITEMS,
  MAX_UTENSIL_LENGTH,
} from "@/lib/recipe-utils";

/** The fields of the "Source & details" block that can be read from a recipe. */
export interface RecipeDetails {
  reference?: string;
  prep_time?: number;
  total_time?: number;
  pairing_wine?: string;
  utensils?: string[];
}

function cleanText(value: unknown, maxLength: number): string | undefined {
  if (typeof value !== "string") return undefined;
  return value.trim().slice(0, maxLength).trim() || undefined;
}

function cleanMinutes(value: unknown): number | undefined {
  const minutes =
    typeof value === "string" && value.trim() ? Number(value) : value;
  if (typeof minutes !== "number" || !Number.isFinite(minutes)) return undefined;
  const rounded = Math.round(minutes);
  return rounded > 0 ? rounded : undefined;
}

function cleanUtensils(value: unknown): string[] | undefined {
  const items = typeof value === "string" ? value.split(/[\n,]/) : value;
  if (!Array.isArray(items)) return undefined;
  const cleaned = items
    .map((item) => cleanText(item, MAX_UTENSIL_LENGTH))
    .filter((item): item is string => Boolean(item));
  const unique = [...new Set(cleaned)].slice(0, MAX_UTENSIL_ITEMS);
  return unique.length > 0 ? unique : undefined;
}

/**
 * Keeps only the usable details from an AI answer. Missing or invalid values
 * are left out, so they never overwrite what is already in the form.
 */
export function pickRecipeDetails(
  source: Record<string, unknown>
): RecipeDetails {
  const details: RecipeDetails = {
    reference: cleanText(source.reference, MAX_REFERENCE_LENGTH),
    prep_time: cleanMinutes(source.prep_time),
    total_time: cleanMinutes(source.total_time),
    pairing_wine: cleanText(source.pairing_wine, MAX_PAIRING_WINE_LENGTH),
    utensils: cleanUtensils(source.utensils),
  };
  return Object.fromEntries(
    Object.entries(details).filter(([, value]) => value !== undefined)
  );
}

/** Converts an ISO 8601 duration, as used by recipe websites, to minutes. */
export function durationToMinutes(duration?: string): number | undefined {
  const match = duration
    ?.trim()
    .match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:\d+(?:\.\d+)?S)?)?$/i);
  if (!match) return undefined;
  const [days, hours, minutes] = match.slice(1).map((part) => Number(part ?? 0));
  return cleanMinutes(days * 1440 + hours * 60 + minutes);
}
