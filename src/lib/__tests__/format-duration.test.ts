import { describe, expect, it } from "vitest";
import { formatDuration, formatLabeledDuration } from "@/lib/format-duration";

describe("formatDuration", () => {
  it.each([
    [0, "0 min"],
    [35, "35 min"],
    [59, "59 min"],
    [60, "1 uur"],
    [90, "1 uur en 30 min"],
    [255, "4 uur en 15 min"],
    [1440, "1 dag"],
    [1470, "1 dag en 30 min"],
    [3005, "2 dagen, 2 uur en 5 min"],
  ])("shows %i minutes as %s", (minutes, text) => {
    expect(formatDuration(minutes, "nl")).toBe(text);
  });

  it("follows the language of the app", () => {
    expect(formatDuration(150, "en")).toBe("2 hours and 30 min");
  });
});

describe("formatLabeledDuration", () => {
  it("only puts a full stop after an abbreviation", () => {
    expect(formatLabeledDuration(75, "Totale tijd", "nl")).toBe(
      "1 uur en 15 min. totale tijd"
    );
    expect(formatLabeledDuration(120, "Totale tijd", "nl")).toBe(
      "2 uur totale tijd"
    );
  });
});
