import { beforeEach, describe, expect, it } from "vitest";
import {
  buildCookSections,
  loadCookProgress,
  saveCookProgress,
} from "@/lib/cook-view";
import type { RecipeIngredient } from "@/types/recipe";

const labels = { instructions: "Instructies", notes: "Notities" };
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
          notes: "",
        },
        labels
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

  it("keeps sections in order, drops empty ones and ends with the notes", () => {
    const sections = buildCookSections(
      {
        sections: [
          { id: "a", title: "Deeg", ingredients: [flour], instructions: "" },
          { id: "b", title: "Leeg", ingredients: [], instructions: "" },
          { id: "c", title: "", ingredients: [], instructions: "1. Bak\nTip" },
        ],
        ingredients: [],
        description: "",
        notes: "Lekker\n\nmet salie",
      },
      labels
    );
    expect(sections.map(({ title }) => title)).toEqual([
      "Deeg",
      "Instructies",
      "Notities",
    ]);
    expect(sections[1]).toMatchObject({ steps: ["Bak"], remarks: ["Tip"] });
    expect(sections[2].remarks).toEqual(["Lekker", "met salie"]);
  });

  it("returns nothing for an empty recipe", () => {
    expect(
      buildCookSections({ ingredients: [], description: "" }, labels)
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
