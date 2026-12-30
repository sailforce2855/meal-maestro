const UNITS = [
  { name: "day", minutes: 1440, display: "long" },
  { name: "hour", minutes: 60, display: "long" },
  { name: "minute", minutes: 1, display: "short" },
] as const;

/** Minutes in a readable form, such as "35 min", "4 uur en 15 min" or "1 dag". */
export function formatDuration(minutes: number, locale: string): string {
  let rest = minutes;
  const parts: string[] = [];
  for (const { name, minutes: size, display } of UNITS) {
    const count = Math.floor(rest / size);
    rest -= count * size;
    if (count > 0 || (name === "minute" && parts.length === 0)) {
      parts.push(
        new Intl.NumberFormat(locale, {
          style: "unit",
          unit: name,
          unitDisplay: display,
        }).format(count)
      );
    }
  }
  return new Intl.ListFormat(locale, { type: "conjunction" }).format(parts);
}

/** A duration followed by what it is, such as "35 min. bereidingstijd". */
export function formatLabeledDuration(
  minutes: number,
  label: string,
  locale: string
): string {
  const duration = formatDuration(minutes, locale);
  const abbreviated = duration.endsWith("min") ? "." : "";
  return `${duration}${abbreviated} ${label.toLowerCase()}`;
}
