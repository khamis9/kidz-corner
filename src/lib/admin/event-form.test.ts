import { describe, expect, it } from "vitest";
import { parseEventForm } from "./event-form";

/**
 * A real browser submits BOTH the "off" hidden fallback and the checkbox's
 * "on" value under the same field name when the box is checked — append()
 * (not set()) mirrors that, unlike a plain object passed to URLSearchParams.
 */
function makeForm(overrides: Record<string, string> = {}, checkboxChecked: boolean): FormData {
  const form = new FormData();
  form.append("title", overrides.title ?? "Test Event");
  form.append("event_date", overrides.event_date ?? "2026-06-01");
  form.append("start_time", overrides.start_time ?? "10:00");
  form.append("description", overrides.description ?? "A test event.");
  form.append("price", overrides.price ?? "");
  form.append("image_url", overrides.image_url ?? "");
  form.append("is_published", "off");
  if (checkboxChecked) form.append("is_published", "on");
  return form;
}

describe("parseEventForm — is_published checkbox reading", () => {
  it("reads is_published as true when the checkbox was checked (hidden fallback submitted first)", () => {
    const result = parseEventForm(makeForm({}, true));
    expect(result.ok).toBe(true);
    expect(result.data?.is_published).toBe(true);
  });

  it("reads is_published as false when the checkbox was left unchecked", () => {
    const result = parseEventForm(makeForm({}, false));
    expect(result.ok).toBe(true);
    expect(result.data?.is_published).toBe(false);
  });
});
