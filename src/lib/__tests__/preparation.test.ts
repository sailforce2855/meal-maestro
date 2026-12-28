import { describe, expect, it } from "vitest";
import {
  applySuggestion,
  findAmount,
  PREPARATIONS,
  suggestPreparations,
  tidyPreparation,
} from "../preparation";

describe("tidyPreparation", () => {
  it.each([
    ["Naar smaak", "naar smaak"],
    ["  in   ringen , ", "in ringen"],
    ["2 eetlepels", "2 el"],
    ["2 eetl", "2 el"],
    ["0,5-1 theel", "0,5-1 tl"],
    ["fijn gehakt", "fijngehakt"],
    ["fijngehakte", "fijngehakt"],
    ["gehakte", "gehakt"],
    ["in reepjes gesneden", "in reepjes"],
    ["in dunne plakken gesneden, geraspte", "in dunne plakken, geraspt"],
    ["voor decoratie", "ter garnering"],
    ["Fijngesneden, garnering", "fijngesneden, ter garnering"],
    ["brunoise", "in kleine blokjes (brunoise)"],
    ["Snuf", "snufje"],
  ])("writes %j as %j", (text, expected) => {
    expect(tidyPreparation(text)).toBe(expected);
  });

  it.each([
    "",
    "Bosche Bollen",
    "zie recept Blini's glutenvrij",
    "gehakte noten erover",
    "korst verwijderd, in 1 cm dikke plakken",
    "in de oven gesmolten",
    "gesneden",
    ...PREPARATIONS,
  ])("leaves %j alone", (text) => {
    expect(tidyPreparation(text)).toBe(text);
  });
});

describe("suggestPreparations", () => {
  it("puts what starts with the typed letters first", () => {
    expect(suggestPreparations("ge", 3)).toEqual(["gesnipperd", "gehakt", "gesneden"]);
    expect(suggestPreparations("ring")).toEqual(["in ringen"]);
  });

  it("only looks at the part after the last comma", () => {
    expect(suggestPreparations("geschild, in ri")).toEqual(["in ringen"]);
    expect(applySuggestion("geschild, in ri", "in ringen")).toBe("geschild, in ringen");
    expect(applySuggestion("ri", "in ringen")).toBe("in ringen");
  });

  it("stays quiet without text or when it is already complete", () => {
    for (const text of ["", "geschild, ", "in ringen", "zelfbedacht"]) {
      expect(suggestPreparations(text)).toEqual([]);
    }
  });
});

describe("findAmount", () => {
  it("recognizes an amount and converts spoons", () => {
    expect(findAmount("2 el")).toEqual({ metric: 30 });
    expect(findAmount("0,5-1 theel")).toEqual({ metric: 1.5 });
    expect(findAmount("½ tl")).toEqual({ metric: 1.5 });
    expect(findAmount("gehakt, 1 eetlepel")).toEqual({ metric: 15 });
    expect(findAmount("180 g")).toEqual({ metric: null });
  });

  it("ignores sizes and other numbers", () => {
    for (const text of ["in 1 cm dikke plakken", "in 4 gelijke delen", "2 lagen", "snufje", ""]) {
      expect(findAmount(text)).toBeNull();
    }
  });
});
