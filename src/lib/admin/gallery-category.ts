/**
 * Cleans up a gallery category name: trims, collapses internal double
 * spaces, and — if it matches an existing category case-insensitively —
 * reuses that category's exact stored spelling, so "birthday parties " and
 * "Birthday Parties" don't end up as two different categories. The public
 * Parties page filters gallery photos by the exact string "Birthday
 * Parties", so keeping spellings merged matters more here than usual.
 */
export function normalizeGalleryCategory(input: string, existingCategories: string[]): string | null {
  const cleaned = input.trim().replace(/\s+/g, " ");
  if (!cleaned) return null;

  const existingMatch = existingCategories.find((c) => c.toLowerCase() === cleaned.toLowerCase());
  return existingMatch ?? cleaned;
}
