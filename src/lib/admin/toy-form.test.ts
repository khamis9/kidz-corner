import { describe, expect, it } from "vitest";
import { parseToyForm } from "./toy-form";

function makeForm(inStockChecked: boolean, featuredChecked: boolean): FormData {
  const form = new FormData();
  form.append("name", "Wooden Blocks");
  form.append("slug", "");
  form.append("category_id", "cat-1");
  form.append("image_url", "");
  form.append("price", "1000");
  form.append("age_range", "3-6 years");
  form.append("description", "Fun wooden blocks.");
  form.append("in_stock", "off");
  if (inStockChecked) form.append("in_stock", "on");
  form.append("featured", "off");
  if (featuredChecked) form.append("featured", "on");
  return form;
}

describe("parseToyForm — checkbox reading", () => {
  it("reads in_stock/featured as true when checked (hidden fallback submitted first, as a real browser does)", () => {
    const result = parseToyForm(makeForm(true, true), []);
    expect(result.ok).toBe(true);
    expect(result.data?.in_stock).toBe(true);
    expect(result.data?.featured).toBe(true);
  });

  it("reads in_stock/featured as false when left unchecked", () => {
    const result = parseToyForm(makeForm(false, false), []);
    expect(result.ok).toBe(true);
    expect(result.data?.in_stock).toBe(false);
    expect(result.data?.featured).toBe(false);
  });

  it("reads mixed checkbox states independently", () => {
    const result = parseToyForm(makeForm(true, false), []);
    expect(result.ok).toBe(true);
    expect(result.data?.in_stock).toBe(true);
    expect(result.data?.featured).toBe(false);
  });
});

describe("parseToyForm — toy_images (additional photos)", () => {
  it("defaults to an empty array when no additional photos were added", () => {
    const result = parseToyForm(makeForm(true, true), []);
    expect(result.ok).toBe(true);
    expect(result.data?.toy_images).toEqual([]);
  });

  it("collects multiple toy_images fields in submission order (matches the repeater's DOM order)", () => {
    const form = makeForm(true, true);
    form.append("toy_images", "/uploads/toys/a.webp");
    form.append("toy_images", "/uploads/toys/b.webp");
    const result = parseToyForm(form, []);
    expect(result.ok).toBe(true);
    expect(result.data?.toy_images).toEqual(["/uploads/toys/a.webp", "/uploads/toys/b.webp"]);
  });

  it("drops blank slots (a photo added but never uploaded before saving)", () => {
    const form = makeForm(true, true);
    form.append("toy_images", "/uploads/toys/a.webp");
    form.append("toy_images", ""); // an empty "Add another photo" slot
    form.append("toy_images", "/uploads/toys/b.webp");
    const result = parseToyForm(form, []);
    expect(result.ok).toBe(true);
    expect(result.data?.toy_images).toEqual(["/uploads/toys/a.webp", "/uploads/toys/b.webp"]);
  });
});
