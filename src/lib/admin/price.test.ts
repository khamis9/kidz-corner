import { describe, expect, it } from "vitest";
import { firstPriceGroupRows, formatNaira, parseOptionalPriceInput, parsePriceInput } from "./price";
import type { PlayPricing } from "../schema";

describe("parsePriceInput", () => {
  it("parses a plain integer", () => {
    expect(parsePriceInput("1500")).toBe(1500);
  });

  it("strips a leading ₦ sign", () => {
    expect(parsePriceInput("₦1500")).toBe(1500);
  });

  it("strips thousands commas", () => {
    expect(parsePriceInput("1,500")).toBe(1500);
  });

  it("strips stray spaces", () => {
    expect(parsePriceInput("₦ 1, 500")).toBe(1500);
  });

  it("allows zero (used for 'Ask for price')", () => {
    expect(parsePriceInput("0")).toBe(0);
  });

  it("rejects negative numbers", () => {
    expect(parsePriceInput("-100")).toBeNull();
  });

  it("rejects decimals", () => {
    expect(parsePriceInput("100.50")).toBeNull();
  });

  it("rejects non-numeric input", () => {
    expect(parsePriceInput("free")).toBeNull();
  });

  it("rejects empty input", () => {
    expect(parsePriceInput("")).toBeNull();
    expect(parsePriceInput("   ")).toBeNull();
  });
});

describe("formatNaira", () => {
  it("formats with a ₦ prefix and thousands separators", () => {
    expect(formatNaira(1500)).toBe("₦1,500");
  });

  it("formats zero", () => {
    expect(formatNaira(0)).toBe("₦0");
  });
});

describe("parseOptionalPriceInput", () => {
  it("treats a blank field as 'no price set'", () => {
    expect(parseOptionalPriceInput("")).toEqual({ ok: true, value: null });
    expect(parseOptionalPriceInput("   ")).toEqual({ ok: true, value: null });
  });

  it("parses a valid price", () => {
    expect(parseOptionalPriceInput("₦12,000")).toEqual({ ok: true, value: 12000 });
  });

  it("rejects non-blank invalid text as a real error, not null", () => {
    expect(parseOptionalPriceInput("free")).toEqual({ ok: false });
  });

  it("rejects a negative price", () => {
    expect(parseOptionalPriceInput("-500")).toEqual({ ok: false });
  });
});

function row(overrides: Partial<PlayPricing>): PlayPricing {
  return { id: "id", group: "Group", group_description: "", label: "Label", price: 1000, sort_order: 0, ...overrides };
}

describe("firstPriceGroupRows", () => {
  it("returns the rows of the group with the lowest sort_order", () => {
    const rows = [
      row({ id: "b1", group: "Packages", sort_order: 5 }),
      row({ id: "a1", group: "Indoor Playground", sort_order: 0 }),
      row({ id: "a2", group: "Indoor Playground", sort_order: 1 }),
      row({ id: "b2", group: "Packages", sort_order: 6 }),
    ];
    expect(firstPriceGroupRows(rows).map((r) => r.id)).toEqual(["a1", "a2"]);
  });

  it("follows a renamed group, since it goes by sort_order, not name", () => {
    const rows = [
      row({ id: "x1", group: "Playground Access", sort_order: 0 }),
      row({ id: "y1", group: "Activity Room", sort_order: 3 }),
    ];
    expect(firstPriceGroupRows(rows).map((r) => r.id)).toEqual(["x1"]);
  });

  it("returns an empty array for no rows", () => {
    expect(firstPriceGroupRows([])).toEqual([]);
  });
});
