import type { PlayPricing } from "../schema";

/**
 * Parses a Naira price typed into a form field ("₦", commas and spaces
 * allowed) into a plain non-negative integer, matching PlayPricingSchema
 * and ToySchema's `price` field. 0 is allowed (toys use it to mean
 * "Ask for price"). Returns null for anything that isn't a whole,
 * non-negative number.
 */
export function parsePriceInput(input: string): number | null {
  const cleaned = input.replace(/[₦,\s]/g, "").trim();
  if (!cleaned) return null;
  if (!/^[0-9]+$/.test(cleaned)) return null;

  const value = Number(cleaned);
  if (!Number.isSafeInteger(value) || value < 0) return null;
  return value;
}

/** Formats a stored integer price back into a friendly "₦1,500" display string. */
export function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString("en-NG")}`;
}

export type OptionalPriceResult = { ok: true; value: number | null } | { ok: false };

/**
 * Parses an OPTIONAL Naira price field (party packages, events): a blank
 * field means "no price set" (shown publicly as "On request" / "Free /
 * ask us"), while non-blank-but-invalid text is a real validation error —
 * unlike parsePriceInput alone, blank and invalid aren't both just null.
 */
export function parseOptionalPriceInput(input: string): OptionalPriceResult {
  const trimmed = input.trim();
  if (!trimmed) return { ok: true, value: null };
  const parsed = parsePriceInput(trimmed);
  if (parsed === null) return { ok: false };
  return { ok: true, value: parsed };
}

/**
 * Rows belonging to whichever price group has the lowest sort_order (the
 * first group shown on /play-and-prices), rather than a hardcoded group
 * name. So the Home pricing teaser keeps working even if the owner
 * renames or reorders groups in /admin.
 */
export function firstPriceGroupRows(rows: PlayPricing[]): PlayPricing[] {
  if (rows.length === 0) return [];
  const firstGroup = [...rows].sort((a, b) => a.sort_order - b.sort_order)[0].group;
  return rows.filter((row) => row.group === firstGroup);
}
