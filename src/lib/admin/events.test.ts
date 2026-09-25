import { describe, expect, it } from "vitest";
import { isPastDate, isValidDateString, splitUpcomingPast } from "./events";
import type { Event } from "../schema";

describe("isValidDateString", () => {
  it("accepts a real date", () => {
    expect(isValidDateString("2026-03-15")).toBe(true);
  });

  it("rejects an invalid day for a 30-day month", () => {
    expect(isValidDateString("2026-04-31")).toBe(false);
  });

  it("rejects February 30th", () => {
    expect(isValidDateString("2026-02-30")).toBe(false);
  });

  it("accepts February 29th on a leap year", () => {
    expect(isValidDateString("2028-02-29")).toBe(true);
  });

  it("rejects February 29th on a non-leap year", () => {
    expect(isValidDateString("2026-02-29")).toBe(false);
  });

  it("rejects a malformed string", () => {
    expect(isValidDateString("15-03-2026")).toBe(false);
    expect(isValidDateString("2026/03/15")).toBe(false);
    expect(isValidDateString("not a date")).toBe(false);
    expect(isValidDateString("")).toBe(false);
  });
});

describe("isPastDate", () => {
  it("is true for a date before today", () => {
    expect(isPastDate("2026-01-01", "2026-03-15")).toBe(true);
  });

  it("is false for today itself", () => {
    expect(isPastDate("2026-03-15", "2026-03-15")).toBe(false);
  });

  it("is false for a future date", () => {
    expect(isPastDate("2026-12-01", "2026-03-15")).toBe(false);
  });
});

function makeEvent(overrides: Partial<Event>): Event {
  return {
    id: "e1",
    title: "Event",
    event_date: "2026-01-01",
    start_time: "10:00",
    description: "desc",
    price: null,
    image_url: null,
    is_published: true,
    ...overrides,
  };
}

describe("splitUpcomingPast", () => {
  it("puts today's date in upcoming, not past", () => {
    const events = [makeEvent({ id: "today", event_date: "2026-03-15" })];
    const { upcoming, past } = splitUpcomingPast(events, "2026-03-15");
    expect(upcoming.map((e) => e.id)).toEqual(["today"]);
    expect(past).toEqual([]);
  });

  it("sorts upcoming soonest-first", () => {
    const events = [
      makeEvent({ id: "later", event_date: "2026-05-01" }),
      makeEvent({ id: "sooner", event_date: "2026-04-01" }),
    ];
    const { upcoming } = splitUpcomingPast(events, "2026-03-15");
    expect(upcoming.map((e) => e.id)).toEqual(["sooner", "later"]);
  });

  it("sorts past most-recent-first", () => {
    const events = [
      makeEvent({ id: "older", event_date: "2026-01-01" }),
      makeEvent({ id: "newer", event_date: "2026-02-01" }),
    ];
    const { past } = splitUpcomingPast(events, "2026-03-15");
    expect(past.map((e) => e.id)).toEqual(["newer", "older"]);
  });
});
