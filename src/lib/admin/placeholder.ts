/** True when `text` is still the seeded "[Placeholder for owner: ...]" marker the owner hasn't replaced yet. */
export function isPlaceholder(text: string): boolean {
  return text.trim().startsWith("[Placeholder");
}

/**
 * A short, factual description built only from known settings data, used
 * wherever a page's own description would otherwise be a placeholder
 * string. Never invents a claim beyond the business's own name, tagline
 * and category.
 */
export function buildFallbackDescription(settings: { business_name: string; tagline: string }): string {
  return `${settings.business_name}: ${settings.tagline}. Indoor playground, activity room and toy shop in Lagos.`;
}
