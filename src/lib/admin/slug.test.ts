import { describe, expect, it } from "vitest";
import { slugify, uniqueSlug } from "./slug";

describe("slugify", () => {
  it("lowercases and hyphenates spaces", () => {
    expect(slugify("Building Blocks")).toBe("building-blocks");
  });

  it("strips accents", () => {
    expect(slugify("Café Décor")).toBe("cafe-decor");
  });

  it("collapses punctuation and repeated separators into single hyphens", () => {
    expect(slugify("Toys & Games!!  (Ages 3+)")).toBe("toys-games-ages-3");
  });

  it("trims leading and trailing hyphens", () => {
    expect(slugify("--Wooden Blocks--")).toBe("wooden-blocks");
  });

  it("handles an already-clean slug unchanged", () => {
    expect(slugify("lego-set")).toBe("lego-set");
  });
});

describe("uniqueSlug", () => {
  it("returns the base slug when it's not taken", () => {
    expect(uniqueSlug("blocks", ["cars", "dolls"])).toBe("blocks");
  });

  it("appends -2 when the base slug is taken", () => {
    expect(uniqueSlug("blocks", ["blocks"])).toBe("blocks-2");
  });

  it("keeps incrementing past -2, -3 until it finds a free slug", () => {
    expect(uniqueSlug("blocks", ["blocks", "blocks-2", "blocks-3"])).toBe("blocks-4");
  });

  it("falls back to 'item' when the base is empty", () => {
    expect(uniqueSlug("", [])).toBe("item");
  });
});
