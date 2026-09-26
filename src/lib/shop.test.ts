import { describe, expect, it } from "vitest";
import { filterToys, paginateToys, queryToys, toyPriceLabel, visibleToys } from "./shop";
import type { Toy, ToyCategory } from "./schema";

const categories: ToyCategory[] = [
  { id: "cat-lego", name: "LEGO", slug: "lego", sort_order: 0 },
  { id: "cat-dolls", name: "Dolls", slug: "dolls", sort_order: 1 },
];

function makeToy(overrides: Partial<Toy>): Toy {
  return {
    id: overrides.id ?? "toy-id",
    name: "Toy",
    slug: "toy",
    category_id: "cat-lego",
    image_url: null,
    toy_images: [],
    price: 5000,
    age_range: "3-6",
    description: "A fun toy.",
    in_stock: true,
    featured: false,
    is_sample: false,
    sort_order: 0,
    ...overrides,
  };
}

const toys: Toy[] = [
  makeToy({ id: "1", name: "Race Car Set", category_id: "cat-lego", description: "Build a speedy racer.", in_stock: true }),
  makeToy({ id: "2", name: "Fairy Doll", category_id: "cat-dolls", description: "A sparkly fairy doll.", in_stock: false }),
  makeToy({ id: "3", name: "Castle Blocks", category_id: "cat-lego", description: "Build your own castle.", in_stock: true }),
  makeToy({ id: "4", name: "Baby Doll", category_id: "cat-dolls", description: "A cuddly baby doll.", in_stock: true }),
];

describe("filterToys", () => {
  it("returns all toys when no filters are given", () => {
    expect(filterToys(toys, categories)).toHaveLength(4);
  });

  it("filters by category slug", () => {
    const result = filterToys(toys, categories, { categorySlug: "lego" });
    expect(result.map((t) => t.id)).toEqual(["1", "3"]);
  });

  it("returns an empty array for an unknown category slug", () => {
    const result = filterToys(toys, categories, { categorySlug: "does-not-exist" });
    expect(result).toEqual([]);
  });

  it("searches name case-insensitively", () => {
    const result = filterToys(toys, categories, { q: "FAIRY" });
    expect(result.map((t) => t.id)).toEqual(["2"]);
  });

  it("searches description case-insensitively", () => {
    const result = filterToys(toys, categories, { q: "castle" });
    expect(result.map((t) => t.id)).toEqual(["3"]);
  });

  it("treats a blank/whitespace search as no filter", () => {
    expect(filterToys(toys, categories, { q: "   " })).toHaveLength(4);
  });

  it("filters to in-stock only", () => {
    const result = filterToys(toys, categories, { inStockOnly: true });
    expect(result.map((t) => t.id)).toEqual(["1", "3", "4"]);
  });

  it("combines category, search and in-stock filters (AND)", () => {
    const result = filterToys(toys, categories, {
      categorySlug: "dolls",
      q: "doll",
      inStockOnly: true,
    });
    expect(result.map((t) => t.id)).toEqual(["4"]);
  });
});

describe("paginateToys", () => {
  const items = Array.from({ length: 25 }, (_, i) => makeToy({ id: String(i), name: `Toy ${i}` }));

  it("returns the first page by default page size", () => {
    const result = paginateToys(items, 1);
    expect(result.items).toHaveLength(12);
    expect(result.items[0].id).toBe("0");
    expect(result.totalPages).toBe(3);
    expect(result.totalCount).toBe(25);
    expect(result.page).toBe(1);
  });

  it("returns the correct slice for a middle page", () => {
    const result = paginateToys(items, 2);
    expect(result.items).toHaveLength(12);
    expect(result.items[0].id).toBe("12");
  });

  it("returns the remainder on the last page", () => {
    const result = paginateToys(items, 3);
    expect(result.items).toHaveLength(1);
    expect(result.items[0].id).toBe("24");
  });

  it("clamps a page number below 1 up to 1", () => {
    expect(paginateToys(items, 0).page).toBe(1);
    expect(paginateToys(items, -5).page).toBe(1);
  });

  it("clamps a page number beyond the last page down to the last page", () => {
    expect(paginateToys(items, 999).page).toBe(3);
  });

  it("treats a non-finite page as page 1", () => {
    expect(paginateToys(items, NaN).page).toBe(1);
  });

  it("returns exactly one (empty) page when there are no items", () => {
    const result = paginateToys([], 1);
    expect(result).toEqual({ items: [], page: 1, totalPages: 1, totalCount: 0 });
  });

  it("respects a custom page size", () => {
    const result = paginateToys(items, 1, 5);
    expect(result.items).toHaveLength(5);
    expect(result.totalPages).toBe(5);
  });
});

describe("queryToys", () => {
  it("filters then paginates in one call", () => {
    const result = queryToys(toys, categories, { categorySlug: "lego", page: 1 }, 1);
    expect(result.totalCount).toBe(2);
    expect(result.totalPages).toBe(2);
    expect(result.items.map((t) => t.id)).toEqual(["1"]);
  });

  it("defaults to page 1 when no page is given", () => {
    const result = queryToys(toys, categories, {});
    expect(result.page).toBe(1);
  });
});

describe("toyPriceLabel", () => {
  it("formats a normal price in Naira", () => {
    expect(toyPriceLabel(7000)).toBe("₦7,000");
  });

  it("shows 'Ask for price' when price is 0", () => {
    expect(toyPriceLabel(0)).toBe("Ask for price");
  });
});

describe("visibleToys", () => {
  const mixed: Toy[] = [
    makeToy({ id: "real-1", is_sample: false }),
    makeToy({ id: "sample-1", is_sample: true }),
    makeToy({ id: "real-2", is_sample: false }),
    makeToy({ id: "sample-2", is_sample: true }),
  ];

  it("hides sample toys when isProd is true", () => {
    expect(visibleToys(mixed, true).map((t) => t.id)).toEqual(["real-1", "real-2"]);
  });

  it("keeps sample toys when isProd is false", () => {
    expect(visibleToys(mixed, false).map((t) => t.id)).toEqual(["real-1", "sample-1", "real-2", "sample-2"]);
  });

  it("returns an empty array when every toy is a sample and isProd is true", () => {
    const allSamples = [makeToy({ id: "s1", is_sample: true }), makeToy({ id: "s2", is_sample: true })];
    expect(visibleToys(allSamples, true)).toEqual([]);
  });
});
