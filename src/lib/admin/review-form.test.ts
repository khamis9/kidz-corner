import { describe, expect, it } from "vitest";
import { parseReviewForm } from "./review-form";

function makeForm(checkboxChecked: boolean): FormData {
  const form = new FormData();
  form.append("author", "Jane D.");
  form.append("rating", "5");
  form.append("text", "Great place for kids!");
  form.append("is_published", "off");
  if (checkboxChecked) form.append("is_published", "on");
  return form;
}

describe("parseReviewForm — is_published checkbox reading", () => {
  it("reads is_published as true when the checkbox was checked (hidden fallback submitted first)", () => {
    const result = parseReviewForm(makeForm(true));
    expect(result.ok).toBe(true);
    expect(result.data?.is_published).toBe(true);
  });

  it("reads is_published as false when the checkbox was left unchecked", () => {
    const result = parseReviewForm(makeForm(false));
    expect(result.ok).toBe(true);
    expect(result.data?.is_published).toBe(false);
  });
});
