import { describe, expect, it } from "vitest";
import { normalizeGalleryCategory } from "./gallery-category";

describe("normalizeGalleryCategory", () => {
  it("trims and collapses internal whitespace", () => {
    expect(normalizeGalleryCategory("  Birthday   Parties  ", [])).toBe("Birthday Parties");
  });

  it("reuses the existing stored spelling on a case-insensitive match", () => {
    expect(normalizeGalleryCategory("birthday parties", ["Birthday Parties"])).toBe("Birthday Parties");
  });

  it("reuses stored spelling even with different internal casing", () => {
    expect(normalizeGalleryCategory("BIRTHDAY PARTIES", ["Birthday Parties"])).toBe("Birthday Parties");
  });

  it("keeps the owner's own capitalization for a brand-new category", () => {
    expect(normalizeGalleryCategory("Toy Launch Day", ["Birthday Parties", "Playground"])).toBe("Toy Launch Day");
  });

  it("returns null for blank input", () => {
    expect(normalizeGalleryCategory("   ", ["Birthday Parties"])).toBeNull();
  });

  it("does not partial-match a category name", () => {
    expect(normalizeGalleryCategory("Birthday", ["Birthday Parties"])).toBe("Birthday");
  });
});
