import { describe, expect, it } from "vitest";
import type { OpeningHour } from "../schema";
import { validateOpeningHour, validateOpeningHours } from "./hours";

function row(overrides: Partial<OpeningHour>): OpeningHour {
  return { day: "Monday", open: "09:00", close: "18:00", closed: false, ...overrides };
}

describe("validateOpeningHour", () => {
  it("passes a valid open/close pair", () => {
    expect(validateOpeningHour(row({}))).toBeNull();
  });

  it("skips validation entirely for a closed day, even with garbage times", () => {
    expect(validateOpeningHour(row({ closed: true, open: null, close: null }))).toBeNull();
  });

  it("rejects a missing open time", () => {
    expect(validateOpeningHour(row({ open: null }))?.message).toMatch(/opening time/);
  });

  it("rejects a missing close time", () => {
    expect(validateOpeningHour(row({ close: null }))?.message).toMatch(/closing time/);
  });

  it("rejects a malformed time string", () => {
    expect(validateOpeningHour(row({ open: "9am" }))?.message).toMatch(/opening time/);
    expect(validateOpeningHour(row({ open: "25:00" }))?.message).toMatch(/opening time/);
  });

  it("rejects close time equal to open time", () => {
    expect(validateOpeningHour(row({ open: "09:00", close: "09:00" }))?.message).toMatch(/after opening/);
  });

  it("rejects close time before open time", () => {
    expect(validateOpeningHour(row({ open: "18:00", close: "09:00" }))?.message).toMatch(/after opening/);
  });
});

describe("validateOpeningHours", () => {
  it("returns no errors for a fully valid week", () => {
    const week = [row({ day: "Monday" }), row({ day: "Tuesday", closed: true, open: null, close: null })];
    expect(validateOpeningHours(week)).toEqual([]);
  });

  it("collects one error per invalid day", () => {
    const week = [
      row({ day: "Monday", open: null }),
      row({ day: "Tuesday" }),
      row({ day: "Wednesday", close: "08:00" }),
    ];
    const errors = validateOpeningHours(week);
    expect(errors).toHaveLength(2);
    expect(errors[0].day).toBe("Monday");
    expect(errors[1].day).toBe("Wednesday");
  });
});
