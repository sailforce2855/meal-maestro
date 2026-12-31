/** Words that say nothing about which recipe is meant. */
const IGNORED = new Set(
  "a an and de een en het met of op recept recepten recipe the uit van voor with".split(" ")
);

const MAX_SUGGESTIONS = 8;

export type TitleMatch<T> =
  | { status: "found"; recipe: T }
  | { status: "ambiguous" | "not_found"; suggestions: T[] };

function toWords(text: string): string[] {
  const words = text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .split(/[^\p{L}\d]+/u)
    .filter(Boolean);
  const telling = words.filter((word) => !IGNORED.has(word));
  return telling.length ? telling : words;
}

/** "broodje" and "broodjes" are the same word, and "tortelli" is in "tortellini". */
function isSameWord(a: string, b: string): boolean {
  if (a === b) return true;
  const [short, long] = a.length < b.length ? [a, b] : [b, a];
  return short.length >= 4 && long.includes(short);
}

/**
 * Finds the recipe that the user means by (part of) its title. When several
 * titles fit, the user has to choose, unless `isExact` tells they already did.
 */
export function matchRecipeTitle<T extends { title: string }>(
  query: string,
  recipes: T[],
  isExact = false
): TitleMatch<T> {
  const wanted = toWords(query);
  if (!wanted.length) return { status: "not_found", suggestions: [] };

  const scored = recipes
    .map((recipe) => {
      const words = toWords(recipe.title);
      const hits = wanted.filter((w) => words.some((word) => isSameWord(w, word)));
      return {
        recipe,
        score: hits.length / wanted.length,
        isSameTitle: words.join(" ") === wanted.join(" "),
      };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || Number(b.isSameTitle) - Number(a.isSameTitle));

  const complete = scored.filter(({ score }) => score === 1);
  const sameTitle = complete.filter(({ isSameTitle }) => isSameTitle);
  if (complete.length === 1 || (isExact && sameTitle.length === 1)) {
    return { status: "found", recipe: (sameTitle[0] ?? complete[0]).recipe };
  }

  return {
    status: complete.length ? "ambiguous" : "not_found",
    suggestions: (complete.length ? complete : scored)
      .slice(0, MAX_SUGGESTIONS)
      .map(({ recipe }) => recipe),
  };
}
