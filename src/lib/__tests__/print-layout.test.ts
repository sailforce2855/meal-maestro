import { describe, expect, it } from "vitest";
import { chooseAutoSize, paginateColumn } from "@/lib/print-layout";

const heading = (section: number) => ({ section, isHeading: true });
const item = (section: number) => ({ section, isHeading: false });
const unit = (index: number) => ({ type: "unit", index });

describe("paginateColumn", () => {
  it("returns one empty page for an empty column", () => {
    expect(
      paginateColumn({
        units: [],
        heights: [],
        firstPageHeight: 100,
        nextPageHeight: 100,
      })
    ).toEqual([[]]);
  });

  it("repeats the heading when a section runs on", () => {
    expect(
      paginateColumn({
        units: [heading(0), item(0), item(0)],
        heights: [10, 40, 40],
        firstPageHeight: 60,
        nextPageHeight: 100,
      })
    ).toEqual([
      [unit(0), unit(1)],
      [{ type: "continued", section: 0 }, unit(2)],
    ]);
  });

  it("does not leave a heading alone at the bottom of a page", () => {
    expect(
      paginateColumn({
        units: [heading(0), item(0), heading(1), item(1)],
        heights: [10, 40, 10, 40],
        firstPageHeight: 65,
        nextPageHeight: 100,
      })
    ).toEqual([
      [unit(0), unit(1)],
      [unit(2), unit(3)],
    ]);
  });

  it("keeps every unit, also when one is taller than a page", () => {
    const pages = paginateColumn({
      units: [heading(0), item(0), item(0)],
      heights: [10, 500, 20],
      firstPageHeight: 50,
      nextPageHeight: 100,
    });
    const indexes = pages
      .flat()
      .flatMap((entry) => (entry.type === "unit" ? [entry.index] : []));
    expect(indexes).toEqual([0, 1, 2]);
  });
});

describe("chooseAutoSize", () => {
  it("prefers large, unless normal saves a page", () => {
    expect(chooseAutoSize({ large: 1, normal: 1 })).toBe("large");
    expect(chooseAutoSize({ large: 2, normal: 2 })).toBe("large");
    expect(chooseAutoSize({ large: 2, normal: 1 })).toBe("normal");
  });
});
