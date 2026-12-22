export interface PrintUnit {
  /** Index of the recipe section this unit belongs to. */
  section: number;
  isHeading: boolean;
}

export type PrintEntry =
  | { type: "unit"; index: number }
  | { type: "continued"; section: number };

export type PrintSize = "large" | "normal";

interface PaginateOptions {
  units: PrintUnit[];
  /** Measured height per unit, in the same order as `units`. */
  heights: number[];
  firstPageHeight: number;
  nextPageHeight: number;
}

/**
 * Divides one print column over pages. Units are never split, a heading always
 * stays with the unit below it, and a section that runs on to the next page
 * starts there with a "continued" heading.
 */
export function paginateColumn({
  units,
  heights,
  firstPageHeight,
  nextPageHeight,
}: PaginateOptions): PrintEntry[][] {
  const pages: PrintEntry[][] = [[]];
  let available = firstPageHeight;

  units.forEach((unit, index) => {
    const next = units[index + 1];
    const needed =
      heights[index] +
      (unit.isHeading && next && !next.isHeading ? heights[index + 1] : 0);

    // An empty first page is allowed (a tall header can fill it), but an empty
    // later page means the unit simply does not fit anywhere.
    const canMoveOn = pages.length === 1 || pages[pages.length - 1].length > 0;
    if (needed > available && canMoveOn) {
      pages.push([]);
      available = nextPageHeight;
      if (!unit.isHeading) {
        const heading = units.findIndex(
          (u) => u.isHeading && u.section === unit.section
        );
        if (heading >= 0) {
          pages[pages.length - 1].push({
            type: "continued",
            section: unit.section,
          });
          available -= heights[heading];
        }
      }
    }

    pages[pages.length - 1].push({ type: "unit", index });
    available -= heights[index];
  });

  return pages;
}

/** Large print, unless normal print saves paper. */
export function chooseAutoSize(pageCounts: Record<PrintSize, number>): PrintSize {
  return pageCounts.normal < pageCounts.large ? "normal" : "large";
}
