import { describe, expect, it } from "vitest";
import {
  formatMenuDate,
  getMenuDishes,
  moveItem,
  sortByCourse,
} from "../menu-utils";

describe("sortByCourse", () => {
  it("puts dishes in serving order and keeps order within a course", () => {
    const dishes = [
      { id: "cake", category: "pastry" },
      { id: "fish", category: "main-course" },
      { id: "soup", category: "soup" },
      { id: "meat", category: "main-course" },
      { id: "odd", category: "unknown" },
      { id: "starter", category: "appetizer" },
    ];
    expect(sortByCourse(dishes).map((dish) => dish.id)).toEqual([
      "starter", "soup", "fish", "meat", "cake", "odd",
    ]);
    expect(dishes[0].id).toBe("cake");
  });
});

describe("getMenuDishes", () => {
  it("follows the menu order and skips deleted recipes", () => {
    const recipes = [{ id: "a" }, { id: "b" }];
    expect(getMenuDishes({ recipe_ids: ["b", "gone", "a"] }, recipes)).toEqual([
      { id: "b" }, { id: "a" },
    ]);
  });
});

describe("moveItem", () => {
  it("moves an item and ignores moves outside the list", () => {
    const items = ["a", "b", "c"];
    expect(moveItem(items, 2, 1)).toEqual(["a", "c", "b"]);
    expect(moveItem(items, 0, 1)).toEqual(["b", "a", "c"]);
    expect(moveItem(items, 0, -1)).toBe(items);
    expect(moveItem(items, 2, 3)).toBe(items);
  });
});

describe("formatMenuDate", () => {
  it("shows the chosen calendar day in the given language", () => {
    expect(formatMenuDate("2027-01-09", "nl")).toBe("Zaterdag 9 januari 2027");
  });
});
