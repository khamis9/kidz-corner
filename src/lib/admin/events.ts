import type { Event } from "../schema";

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/** True for a real calendar date in "YYYY-MM-DD" form (rejects e.g. 2026-02-30). */
export function isValidDateString(value: string): boolean {
  const match = value.match(DATE_PATTERN);
  if (!match) return false;
  const [, yearStr, monthStr, dayStr] = match;
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/** True when `dateStr` is strictly before `todayStr` (both "YYYY-MM-DD", plain string comparison). */
export function isPastDate(dateStr: string, todayStr: string): boolean {
  return dateStr < todayStr;
}

export interface UpcomingPastSplit<T> {
  upcoming: T[];
  past: T[];
}

/**
 * Splits events into upcoming (today or later, soonest first) and past
 * (before today, most recent first) using the given "YYYY-MM-DD" cutoff —
 * pass `getLagosDateString()` so "today" always means Africa/Lagos, not
 * the server's own timezone. Shared by the admin list and the public
 * Events page so the two never drift apart.
 */
export function splitUpcomingPast(events: Event[], todayStr: string): UpcomingPastSplit<Event> {
  const upcoming = events
    .filter((event) => !isPastDate(event.event_date, todayStr))
    .sort((a, b) => a.event_date.localeCompare(b.event_date));
  const past = events
    .filter((event) => isPastDate(event.event_date, todayStr))
    .sort((a, b) => b.event_date.localeCompare(a.event_date));
  return { upcoming, past };
}
