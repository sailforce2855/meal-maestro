import { describe, expect, it } from "vitest";
import {
  parseSteps,
  tidyInstructions,
  tidyTemperatures,
} from "@/lib/recipe-steps";

describe("tidyTemperatures", () => {
  it.each([
    ["op 220 0C. Rooster", "op 220 °C. Rooster"],
    ["op 2200C.", "op 220 °C."],
    ["op 180C", "op 180 °C"],
    ["op 180°C.", "op 180 °C."],
    ["op 180 ° C", "op 180 °C"],
    ["op 180º C", "op 180 °C"],
    ["op 180 graden Celsius", "op 180 °C"],
    ["op 180 °C Celsius.", "op 180 °C."],
    ["op 150-160 graden", "op 150-160 °C"],
    ["op 180° bakken", "op 180 °C bakken"],
    ["op 180°.", "op 180 °C."],
    ["op 180 °C", "op 180 °C"],
  ])("writes %s as %s", (text, expected) => {
    expect(tidyTemperatures(text)).toBe(expected);
  });

  it.each([
    "Pers 5 Citroenen en 1 Cup room",
    "Bak 20 seconden, 100 g",
    "Draai de plaat halverwege 180 graden",
  ])("leaves %s alone", (text) => {
    expect(tidyTemperatures(text)).toBe(text);
  });

  it("waits for the end of a word while typing", () => {
    expect(tidyTemperatures("op 180 C", true)).toBe("op 180 C");
    expect(tidyTemperatures("op 180 °C C", true)).toBe("op 180 °C C");
    expect(tidyTemperatures("op 180 C ", true)).toBe("op 180 °C ");
  });
});

describe("steps", () => {
  it("numbers the steps again and keeps the text below them", () => {
    expect(
      tidyInstructions("1. Kook\n2. Bak op 200C\nTip: met zout\n2. Pluk\n\n7. Eet")
    ).toBe("1. Kook\n2. Bak op 200 °C\n3. Pluk\n4. Eet\nTip: met zout");
  });

  it("reads lines without numbers as steps", () => {
    expect(parseSteps("Kook\n- Bak\n\n1.5 dl water erbij")).toEqual({
      steps: ["Kook", "Bak", "1.5 dl water erbij"],
      remark: "",
    });
  });

  it("keeps an empty text empty and does not change tidy text", () => {
    expect(tidyInstructions(" \n")).toBe("");
    expect(tidyInstructions("1. Kook\n2. Bak")).toBe("1. Kook\n2. Bak");
  });
});
