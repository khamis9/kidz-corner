const COMBINING_MARKS = /[̀-ͯ]/g;

/** Turns a display name into a URL-safe slug: lowercase, ASCII, hyphenated. */
export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(COMBINING_MARKS, "") // strip accents left behind by NFKD (e.g. "é" -> "e" + U+0301)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Appends -2, -3, ... until the slug doesn't collide with any of
 * `existingSlugs`. `existingSlugs` should exclude the record being
 * renamed/edited (if any), so a toy keeping its own slug isn't flagged
 * as a collision with itself.
 */
export function uniqueSlug(base: string, existingSlugs: Iterable<string>): string {
  const taken = new Set(existingSlugs);
  const slugBase = base || "item";
  if (!taken.has(slugBase)) return slugBase;

  let counter = 2;
  while (taken.has(`${slugBase}-${counter}`)) {
    counter += 1;
  }
  return `${slugBase}-${counter}`;
}
