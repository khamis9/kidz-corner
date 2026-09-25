import { describe, expect, it } from "vitest";
import { getLagosDateString, getTodayHours, isOpenNow } from "./hours";
import { seedSettings } from "./repo/seed-data";

// seedSettings.opening_hours: Monday closed, Tuesday-Sunday 09:00-19:00.
// Lagos is UTC+1 year-round (no DST), so a UTC timestamp of HH:00 is always
// Lagos HH+1:00 — these ISO strings are written as "Lagos time minus 1 hour".
const { opening_hours } = seedSettings;

// 2026-09-21 is a Monday, 2026-09-22 is a Tuesday (confirmed against the
// real calendar), used throughout as fixed reference dates.

describe("getTodayHours", () => {
  it("finds Monday's (closed) entry", () => {
    const monday10amLagos = new Date("2026-09-21T09:00:00Z");
    const today = getTodayHours(opening_hours, monday10amLagos);
    expect(today).toEqual({ day: "Monday", open: null, close: null, closed: true });
  });

  it("finds Tuesday's entry", () => {
    const tuesdayNoonLagos = new Date("2026-09-22T11:00:00Z");
    const today = getTodayHours(opening_hours, tuesdayNoonLagos);
    expect(today).toEqual({ day: "Tuesday", open: "09:00", close: "19:00", closed: false });
  });

  it("uses the Africa/Lagos calendar day even when the UTC date has already rolled over", () => {
    // 2026-09-22T23:30:00Z is 2026-09-23 00:30 in Lagos (UTC+1) — Wednesday.
    const lateUtc = new Date("2026-09-22T23:30:00Z");
    const today = getTodayHours(opening_hours, lateUtc);
    expect(today?.day).toBe("Wednesday");
  });
});

describe("isOpenNow", () => {
  it("is closed all day Monday", () => {
    expect(isOpenNow(opening_hours, new Date("2026-09-21T00:30:00Z"))).toBe(false); // Monday 01:30 Lagos
    expect(isOpenNow(opening_hours, new Date("2026-09-21T11:00:00Z"))).toBe(false); // Monday noon Lagos
    expect(isOpenNow(opening_hours, new Date("2026-09-21T20:00:00Z"))).toBe(false); // Monday 21:00 Lagos
  });

  it("is closed before opening on a normal day", () => {
    const beforeOpen = new Date("2026-09-22T07:59:00Z"); // Tuesday 08:59 Lagos
    expect(isOpenNow(opening_hours, beforeOpen)).toBe(false);
  });

  it("is open exactly at the opening boundary (inclusive)", () => {
    const atOpen = new Date("2026-09-22T08:00:00Z"); // Tuesday 09:00 Lagos
    expect(isOpenNow(opening_hours, atOpen)).toBe(true);
  });

  it("is open during business hours", () => {
    const midday = new Date("2026-09-22T11:00:00Z"); // Tuesday 12:00 Lagos
    expect(isOpenNow(opening_hours, midday)).toBe(true);
  });

  it("is closed exactly at the closing boundary (exclusive)", () => {
    const atClose = new Date("2026-09-22T18:00:00Z"); // Tuesday 19:00 Lagos
    expect(isOpenNow(opening_hours, atClose)).toBe(false);
  });

  it("is closed after closing", () => {
    const afterClose = new Date("2026-09-22T19:00:00Z"); // Tuesday 20:00 Lagos
    expect(isOpenNow(opening_hours, afterClose)).toBe(false);
  });

  it("evaluates correctly regardless of the wall-clock UTC date rollover", () => {
    // 2026-09-22T23:30:00Z is Wednesday 00:30 in Lagos — before opening.
    expect(isOpenNow(opening_hours, new Date("2026-09-22T23:30:00Z"))).toBe(false);
  });
});

describe("getLagosDateString", () => {
  it("formats as YYYY-MM-DD in the Africa/Lagos calendar", () => {
    expect(getLagosDateString(new Date("2026-09-22T11:00:00Z"))).toBe("2026-09-22");
  });

  it("rolls over to the next Lagos calendar day after 23:00 UTC", () => {
    expect(getLagosDateString(new Date("2026-09-22T23:30:00Z"))).toBe("2026-09-23");
  });
});
