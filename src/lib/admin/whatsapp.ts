/**
 * Normalizes a WhatsApp number typed by a non-technical owner (spaces,
 * dashes, brackets, a leading 0 or +234, etc.) into the plain
 * "digits only, international format" shape SiteSettingsSchema requires
 * (e.g. "2348012345678"). Assumes Nigeria (234) when a local 0-prefixed
 * number is given, since that's the only market this business serves.
 * Returns null when the input can't be turned into a plausible number.
 */
export function normalizeWhatsAppNumber(input: string): string | null {
  const digits = input.replace(/[^0-9]/g, "");
  if (!digits) return null;

  let normalized = digits;
  if (normalized.startsWith("00")) {
    normalized = normalized.slice(2);
  }
  if (normalized.startsWith("234")) {
    // already international
  } else if (normalized.startsWith("0")) {
    normalized = `234${normalized.slice(1)}`;
  } else if (normalized.length === 10) {
    // a 10-digit local number with no leading 0 (e.g. "8012345678")
    normalized = `234${normalized}`;
  }

  if (!/^[0-9]{10,15}$/.test(normalized)) return null;
  return normalized;
}

/** wa.me deep link for a normalized international-format number. */
export function whatsAppTestLink(normalizedNumber: string): string {
  return `https://wa.me/${normalizedNumber}`;
}
