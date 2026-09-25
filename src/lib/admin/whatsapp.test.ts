import { describe, expect, it } from "vitest";
import { normalizeWhatsAppNumber, whatsAppTestLink } from "./whatsapp";

describe("normalizeWhatsAppNumber", () => {
  it("converts a local 0-prefixed number to international format", () => {
    expect(normalizeWhatsAppNumber("08012345678")).toBe("2348012345678");
  });

  it("strips spaces, dashes and brackets", () => {
    expect(normalizeWhatsAppNumber("0801 234 5678")).toBe("2348012345678");
    expect(normalizeWhatsAppNumber("0801-234-5678")).toBe("2348012345678");
    expect(normalizeWhatsAppNumber("(0801) 234-5678")).toBe("2348012345678");
  });

  it("accepts an already-international number with a + prefix", () => {
    expect(normalizeWhatsAppNumber("+2348012345678")).toBe("2348012345678");
  });

  it("accepts a 00-international-prefixed number", () => {
    expect(normalizeWhatsAppNumber("002348012345678")).toBe("2348012345678");
  });

  it("assumes 234 for a bare 10-digit local number with no leading 0", () => {
    expect(normalizeWhatsAppNumber("8012345678")).toBe("2348012345678");
  });

  it("leaves an already-correct number unchanged", () => {
    expect(normalizeWhatsAppNumber("2348012345678")).toBe("2348012345678");
  });

  it("returns null for empty or non-numeric input", () => {
    expect(normalizeWhatsAppNumber("")).toBeNull();
    expect(normalizeWhatsAppNumber("abc")).toBeNull();
  });

  it("returns null for a number that's too short after normalizing", () => {
    expect(normalizeWhatsAppNumber("123")).toBeNull();
  });

  it("returns null for a number that's too long", () => {
    expect(normalizeWhatsAppNumber("234801234567890123")).toBeNull();
  });
});

describe("whatsAppTestLink", () => {
  it("builds a wa.me link", () => {
    expect(whatsAppTestLink("2348012345678")).toBe("https://wa.me/2348012345678");
  });
});
