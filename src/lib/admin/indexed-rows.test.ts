import { describe, expect, it } from "vitest";
import { collectIndexedRows } from "./indexed-rows";

describe("collectIndexedRows", () => {
  it("collects rows in ascending index order, tolerating gaps", () => {
    const form = new FormData();
    form.append("highlight_0_title", "First");
    form.append("highlight_5_title", "Second");
    const rows = collectIndexedRows(form, "highlight", ["title"]);
    expect(rows).toEqual([{ title: "First" }, { title: "Second" }]);
  });

  it("reads a checked checkbox's 'on' value even though its hidden 'off' fallback is submitted first", () => {
    const form = new FormData();
    form.append("hours_0_day", "Monday");
    form.append("hours_0_closed", "off");
    form.append("hours_0_closed", "on");
    const rows = collectIndexedRows(form, "hours", ["day", "closed"]);
    expect(rows).toEqual([{ day: "Monday", closed: "on" }]);
  });

  it("reads 'off' for an unchecked checkbox (only the hidden fallback submits)", () => {
    const form = new FormData();
    form.append("hours_0_day", "Tuesday");
    form.append("hours_0_closed", "off");
    const rows = collectIndexedRows(form, "hours", ["day", "closed"]);
    expect(rows).toEqual([{ day: "Tuesday", closed: "off" }]);
  });

  it("trims values and defaults a missing field to an empty string", () => {
    const form = new FormData();
    form.append("highlight_0_title", "  Spaced  ");
    const rows = collectIndexedRows(form, "highlight", ["title", "text"]);
    expect(rows).toEqual([{ title: "Spaced", text: "" }]);
  });

  it("returns an empty array when no rows are present", () => {
    const form = new FormData();
    expect(collectIndexedRows(form, "highlight", ["title"])).toEqual([]);
  });
});
