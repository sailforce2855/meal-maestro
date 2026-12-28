import { lowercaseFirst } from "@/lib/ingredient-standard";

/** Common ways to prepare an ingredient, in the spelling used everywhere. */
export const PREPARATIONS = [
  "naar smaak",
  "snufje",
  "handje",
  "gesnipperd",
  "gehakt",
  "fijngehakt",
  "grof gehakt",
  "gesneden",
  "fijngesneden",
  "geraspt",
  "in blokjes",
  "in kleine blokjes",
  "in kleine blokjes (brunoise)",
  "in plakjes",
  "in dunne plakjes",
  "in plakken",
  "in ringen",
  "in reepjes",
  "in stukjes",
  "gehalveerd",
  "geperst",
  "geschild",
  "gepeld",
  "gespoeld",
  "schoongemaakt",
  "ontpit",
  "uitgelekt",
  "verkruimeld",
  "gesmolten",
  "op kamertemperatuur",
  "geroosterd",
  "uit de molen",
  "sap",
  "rasp",
  "ter garnering",
  "om te bestuiven",
  "voor het kookwater",
];

/** Different ways of writing the same thing; applied in this order. */
const SPELLINGS: [RegExp, string][] = [
  [/(\d\s*)(?:eetlepels?|eetl)\b\.?/gi, "$1el"],
  [/(\d\s*)(?:theelepels?|theel)\b\.?/gi, "$1tl"],
  [/\b(fijn) (gehakt|gesneden|gesnipperd)/gi, "$1$2"],
  [/\b(in (?:[^\s,]+ ){0,4}[^\s,]+(?:jes|en)) gesneden\b/gi, "$1"],
  // "gehakte" with nothing after it was meant to describe the ingredient itself
  [/(gehakt|geraspt|gesnipperd)e(?=\s*(?:,|$))/gi, "$1"],
];

const SAME_PART: [RegExp, string][] = [
  [/^(?:(?:voor|als|ter) (?:de )?)?(?:garnering|decoratie)$/i, "ter garnering"],
  [/^(?:in )?brunoise$/i, "in kleine blokjes (brunoise)"],
  [/^(?:een )?snuf(?:je)?$/i, "snufje"],
  [/^(?:een )?handje$/i, "handje"],
];

/** House style for a preparation, such as "in reepjes, ter garnering". */
export function tidyPreparation(text: string): string {
  let tidy = text.replace(/\s+/g, " ");
  for (const [pattern, spelling] of SPELLINGS) {
    tidy = tidy.replace(pattern, spelling);
  }
  tidy = tidy
    .split(/\s*,(?!\d)\s*/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map(
      (part) => SAME_PART.find(([pattern]) => pattern.test(part))?.[1] ?? part
    )
    .join(", ");
  // A second capital makes it a name, such as "Bosche Bollen"
  return /^\S+ \p{Lu}/u.test(tidy) ? tidy : lowercaseFirst(tidy);
}

/** Splits off the part that is being typed: "gewassen, in r" gives "in r". */
function splitLastPart(text: string) {
  const start = text.lastIndexOf(",") + 1;
  return { before: text.slice(0, start), last: text.slice(start).trim() };
}

/** Preparations that fit what is being typed; the best matches come first. */
export function suggestPreparations(text: string, limit = 5): string[] {
  const typed = splitLastPart(text).last.toLowerCase();
  if (!typed || PREPARATIONS.includes(typed)) return [];
  const startsWithTyped = (words: string) => words.startsWith(typed);
  return [
    ...PREPARATIONS.filter(startsWithTyped),
    ...PREPARATIONS.filter(
      (words) =>
        !startsWithTyped(words) && words.split(" ").some(startsWithTyped)
    ),
  ].slice(0, limit);
}

/** Replaces the part that is being typed by the chosen suggestion. */
export function applySuggestion(text: string, suggestion: string): string {
  const { before } = splitLastPart(text);
  return before ? `${before} ${suggestion}` : suggestion;
}

const AMOUNT =
  /(?:^|,\s)\s*(?:ca\.? |circa |ongeveer )?(\d+(?:[.,]\d+)?|[½¼¾])(?:\s*(?:-|à|tot)\s*\d+(?:[.,]\d+)?)?\s*(el|eetl|eetlepels?|tl|theel|theelepels?|g|gr|gram|kg|ml|cl|dl|l|liter|st|stuks?)(?![\p{L}\d])/iu;

const FRACTIONS: Record<string, number> = { "½": 0.5, "¼": 0.25, "¾": 0.75 };

/** Metric amount of a spoon, the same in grams as in millilitres. */
export const METRIC_PER_SPOON = { tbsp: 15, tsp: 3 };

/**
 * An amount that was typed as a preparation, which would not follow the number
 * of servings. `metric` is only known for spoons.
 */
export function findAmount(text: string): { metric: number | null } | null {
  const match = text.match(AMOUNT);
  if (!match) return null;
  const amount = FRACTIONS[match[1]] ?? parseFloat(match[1].replace(",", "."));
  const unit = match[2].toLowerCase();
  const perSpoon = /^e/.test(unit)
    ? METRIC_PER_SPOON.tbsp
    : /^t/.test(unit)
      ? METRIC_PER_SPOON.tsp
      : null;
  return {
    metric: perSpoon && Math.round(amount * perSpoon * 100) / 100,
  };
}
