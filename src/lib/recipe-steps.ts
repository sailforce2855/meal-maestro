/** Instructions as separate steps, plus the text below them that is not a step. */
export interface RecipeSteps {
  steps: string[];
  remark: string;
}

const NUMBERED = /^\s*\d+[.)]\s+/;
const NUMBER_OR_BULLET = /^\s*(?:\d+[.)]|[-•*])\s+/;

/** "Draai 180 graden" is a turn and not a temperature. */
const TURN = /\b(?:draai|kantel|turn|rotate)[^.]*$/i;

/**
 * Writes temperatures as "180 °C", also when they were typed as "180 0C",
 * "180C" or "180 graden". While typing only finished words are changed, so
 * that "5 Citroenen" is left alone.
 */
export function tidyTemperatures(text: string, isTyping = false): string {
  const end = isTyping ? "(?=[\\s.,;:)])" : "(?![\\p{L}\\d])";
  const gap = "[^\\S\\n]*";
  const patterns = [
    // The zero of a typed degree sign glued to the number: "2200C"
    `(\\d{3})0C${end}`,
    `(\\d)(?:${gap}[°º˚⁰]${gap}[Cc]|[^\\S\\n]+[0oO]${gap}C|${gap}C|${gap}graden)(?:\\s+[Cc]elsius)?${end}`,
  ];
  if (!isTyping) {
    patterns.push(`(\\d)${gap}[°º˚⁰](?![\\p{L}\\d])(?!${gap}(?:C|F|hoek)(?![\\p{L}]))`);
  }

  return patterns
    .reduce(
      (result, pattern) =>
        result.replace(
          new RegExp(pattern, "gu"),
          (match: string, digits: string, offset: number, whole: string) =>
            TURN.test(whole.slice(0, offset)) ? match : `${digits} °C`
        ),
      text
    )
    .replace(new RegExp(`°C\\s+[Cc]elsius${end}`, "gu"), "°C");
}

/** Splits text into lines without the numbers or bullets in front of them. */
export function splitLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(NUMBER_OR_BULLET, "").trim());
}

/** Without any numbers every line is a step; otherwise only the numbered ones. */
export function parseSteps(instructions: string): RecipeSteps {
  const lines = instructions
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (!lines.some((line) => NUMBERED.test(line))) {
    return { steps: splitLines(lines.join("\n")).filter(Boolean), remark: "" };
  }
  return {
    steps: lines
      .filter((line) => NUMBERED.test(line))
      .map((line) => line.replace(NUMBERED, "")),
    remark: lines.filter((line) => !NUMBERED.test(line)).join("\n"),
  };
}

/** The steps as one text, numbered from 1 and without empty ones. */
export function formatSteps({ steps, remark }: RecipeSteps): string {
  return [
    ...steps
      .map((step) => tidyTemperatures(step.replace(NUMBERED, "").trim()))
      .filter(Boolean)
      .map((step, index) => `${index + 1}. ${step}`),
    tidyTemperatures(remark.trim()),
  ]
    .filter(Boolean)
    .join("\n");
}

export const tidyInstructions = (instructions: string): string =>
  formatSteps(parseSteps(instructions));
