const MAX_LINE_LENGTH = 200;

/**
 * Cleans a list of short text lines (party package inclusions, themes,
 * decorations, etc.): trims each, drops anything that's blank after
 * trimming, and caps how long any single line can be so one giant paste
 * can't blow out a card layout on the public site.
 */
export function cleanLines(lines: string[], maxLength: number = MAX_LINE_LENGTH): string[] {
  return lines
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => (line.length > maxLength ? line.slice(0, maxLength) : line));
}

/** Splits a textarea's raw value into cleaned lines, one item per line. */
export function parseTextareaLines(raw: string, maxLength: number = MAX_LINE_LENGTH): string[] {
  return cleanLines(raw.split("\n"), maxLength);
}
