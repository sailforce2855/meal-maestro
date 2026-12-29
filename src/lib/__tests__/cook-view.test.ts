import { beforeEach, describe, expect, it } from "vitest";
import {
  buildCookSections,
  loadCookProgress,
  saveCookProgress,
} from "@/lib/cook-view";
import type { RecipeIngredient } from "@/types/recipe";

const flour: RecipeIngredient = {
  id: "1",
  name: "bloem",
  amount: 100,
  unit: "g",
};

describe("buildCookSections", () => {
  it("makes one card of a recipe without sections", () => {
    expect(
      buildCookSections(
        {
          sections: null,
          ingredients: [flour],
          description: "1. Meng\n2. Bak",
        },
        "Instructies"
      )
    ).toEqual([
      {
        title: "Instructies",
        ingredients: [flour],
        steps: ["Meng", "Bak"],
        remarks: [],
      },
    ]);
  });

  it("keeps sections in order, drops empty ones and leaves out the notes", () => {
    const recipe = {
        sections: [
          { id: "a", title: "Deeg", ingredients: [flour], instructions: "" },
          { id: "b", title: "Leeg", ingredients: [], instructions: "" },
          { id: "c", title: "", ingredients: [], instructions: "1. Bak\nTip" },
        ],
        ingredients: [],
        description: "",
        notes: "Voor de buren",
      };
    const sections = buildCookSections(recipe, "Instructies");
    expect(sections.map(({ title }) => title)).toEqual([
      "Deeg",
      "Instructies",
    ]);
    expect(sections[1]).toMatchObject({ steps: ["Bak"], remarks: ["Tip"] });
  });

  it("returns nothing for an empty recipe", () => {
    expect(
      buildCookSections({ ingredients: [], description: "" }, "Instructies")
    ).toEqual([]);
  });
});

describe("cook progress", () => {
  const recipe = { id: "r1", updated_at: "2026-01-01" };
  const hour = 60 * 60 * 1000;

  beforeEach(() => localStorage.clear());

  it("restores ticks for the same recipe only", () => {
    saveCookProgress(recipe, new Set(["s0-0"]), 0);
    expect(loadCookProgress(recipe, hour)).toEqual(new Set(["s0-0"]));
    expect(loadCookProgress({ ...recipe, id: "r2" }, hour).size).toBe(0);
  });

  it("forgets ticks after twelve hours or when the recipe changed", () => {
    saveCookProgress(recipe, new Set(["s0-0"]), 0);
    expect(loadCookProgress(recipe, 12 * hour).size).toBe(0);
    expect(
      loadCookProgress({ ...recipe, updated_at: "2026-01-02" }, hour).size
    ).toBe(0);
  });

  it("survives unreadable storage and removes empty progress", () => {
    localStorage.setItem("meal-maestro-cook-r1", "{");
    expect(loadCookProgress(recipe).size).toBe(0);
    saveCookProgress(recipe, new Set());
    expect(localStorage.length).toBe(0);
  });
});
