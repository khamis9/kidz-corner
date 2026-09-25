import type { Toy, ToyCategory } from "./schema";
import { formatNaira } from "./whatsapp";

export const TOYS_PER_PAGE = 12;

/**
 * Hides sample/demo toys from real visitors once the site is live. The
 * owner still sees and manages them in /admin regardless of environment;
 * this only affects what the public pages read from `repo`.
 */
export function visibleToys(toys: Toy[], isProd: boolean): Toy[] {
  return isProd ? toys.filter((toy) => !toy.is_sample) : toys;
}

export interface ToyFilters {
  /** A ToyCategory.slug — not an id, since the slug is what appears in the URL. */
  categorySlug?: string | null;
  /** Free-text search, matched case-insensitively against name and description. */
  q?: string | null;
  inStockOnly?: boolean;
}

/**
 * Applies category, search and in-stock filters (AND'd together).
 * An unknown categorySlug matches no category, so it naturally yields an
 * empty result rather than silently falling back to "all toys".
 */
export function filterToys(toys: Toy[], categories: ToyCategory[], filters: ToyFilters = {}): Toy[] {
  let result = toys;

  if (filters.categorySlug) {
    const category = categories.find((c) => c.slug === filters.categorySlug);
    result = result.filter((toy) => toy.category_id === category?.id);
  }

  const q = filters.q?.trim().toLowerCase();
  if (q) {
    result = result.filter(
      (toy) => toy.name.toLowerCase().includes(q) || toy.description.toLowerCase().includes(q),
    );
  }

  if (filters.inStockOnly) {
    result = result.filter((toy) => toy.in_stock);
  }

  return result;
}

export interface PaginatedToys {
  items: Toy[];
  /** The actual page rendered, clamped into [1, totalPages]. */
  page: number;
  totalPages: number;
  totalCount: number;
}

/** Slices `toys` into a page, clamping an out-of-range or invalid page number into bounds. */
export function paginateToys(toys: Toy[], page: number, perPage: number = TOYS_PER_PAGE): PaginatedToys {
  const totalCount = toys.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / perPage));
  const requested = Math.floor(page);
  const clampedPage = Number.isFinite(requested) ? Math.min(Math.max(1, requested), totalPages) : 1;
  const start = (clampedPage - 1) * perPage;

  return {
    items: toys.slice(start, start + perPage),
    page: clampedPage,
    totalPages,
    totalCount,
  };
}

export interface ToyQuery extends ToyFilters {
  page?: number;
}

/** Filters then paginates in one call — what the shop listing page actually needs. */
export function queryToys(
  toys: Toy[],
  categories: ToyCategory[],
  query: ToyQuery = {},
  perPage: number = TOYS_PER_PAGE,
): PaginatedToys {
  const filtered = filterToys(toys, categories, query);
  return paginateToys(filtered, query.page ?? 1, perPage);
}

/** "Ask for price" for a 0 (unset) price, otherwise the formatted Naira amount. */
export function toyPriceLabel(price: number): string {
  return price === 0 ? "Ask for price" : formatNaira(price);
}
