const { where, fullRow } = vi.hoisted(() => ({
  where: vi.fn(),
  fullRow: {
    id: "r1",
    title: "Broodjes meergranen",
    ingredients: [{ id: "i", name: "tarwebloem", amount: 825, unit: "g" }],
    sections: [],
    servings: 24,
    description: "1. Kneed het deeg.",
    category: "side-dish",
    notes: "Voor de buren",
  },
}));

vi.mock("@/db", () => ({
  db: { select: () => ({ from: () => ({ where }) }) },
}));

import { lookUpSavedRecipe } from "../saved-recipe-lookup";

const titles = [
  { id: "r1", title: "Broodjes meergranen" },
  { id: "r2", title: "Pizza glutenvrij" },
  { id: "r3", title: "Pizza salami" },
];

describe("lookUpSavedRecipe", () => {
  beforeEach(() => {
    where.mockReset().mockResolvedValueOnce(titles).mockResolvedValueOnce([fullRow]);
  });

  it("returns the whole recipe without the personal notes", async () => {
    const text = await lookUpSavedRecipe("u1", '{"title":"broodjes meergranen"}');
    expect(text).toContain("825 g tarwebloem");
    expect(text).toContain("1. Kneed het deeg.");
    expect(text).not.toContain("buren");
  });

  it("asks which recipe is meant when several fit", async () => {
    const text = await lookUpSavedRecipe("u1", '{"title":"pizza"}');
    expect(text).toContain("- Pizza glutenvrij\n- Pizza salami");
    expect(text).toContain("ask the user");
    expect(where).toHaveBeenCalledTimes(1);
  });

  it.each(['{"title":"appeltaart"}', "{}", "geen json"])(
    "does not let the AI make up a recipe for %s",
    async (args) => {
      expect(await lookUpSavedRecipe("u1", args)).toContain("do NOT make up");
    }
  );
});
