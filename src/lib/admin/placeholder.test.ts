import { describe, expect, it } from "vitest";
import { buildFallbackDescription, isPlaceholder } from "./placeholder";

describe("isPlaceholder", () => {
  it("detects the seeded placeholder marker", () => {
    expect(isPlaceholder("[Placeholder for owner: write something.]")).toBe(true);
  });

  it("detects the marker even with leading whitespace", () => {
    expect(isPlaceholder("  [Placeholder for owner: write something.]")).toBe(true);
  });

  it("is false for real, owner-written text", () => {
    expect(isPlaceholder("We are a fun play centre in Lagos.")).toBe(false);
  });

  it("is false for empty text", () => {
    expect(isPlaceholder("")).toBe(false);
  });

  it("does not match the word 'placeholder' appearing elsewhere in a sentence", () => {
    expect(isPlaceholder("This is not a placeholder, it's real.")).toBe(false);
  });
});

describe("buildFallbackDescription", () => {
  it("builds a description from only business_name and tagline", () => {
    expect(buildFallbackDescription({ business_name: "Kidz Corner", tagline: "Making Memories" })).toBe(
      "Kidz Corner: Making Memories. Indoor playground, activity room and toy shop in Lagos.",
    );
  });
});
