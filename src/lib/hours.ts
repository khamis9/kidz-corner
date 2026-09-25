import type { OpeningHour } from "./schema";

const LAGOS_TIME_ZONE = "Africa/Lagos";

const WEEKDAY_FORMATTER = new Intl.DateTimeFormat("en-US", {
  timeZone: LAGOS_TIME_ZONE,
  weekday: "long",
});

const TIME_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  timeZone: LAGOS_TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const DATE_FORMATTER = new Intl.DateTimeFormat("en-CA", {
  timeZone: LAGOS_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Today's date as "YYYY-MM-DD" in the Africa/Lagos calendar, regardless of server timezone. */
export function getLagosDateString(now: Date = new Date()): string {
  return DATE_FORMATTER.format(now);
}

/** Minutes since midnight, in the Africa/Lagos wall-clock time of `date`. */
function minutesInLagos(date: Date): number {
  const [hours, minutes] = TIME_FORMATTER.format(date).split(":").map(Number);
  return hours * 60 + minutes;
}

function weekdayInLagos(date: Date): string {
  return WEEKDAY_FORMATTER.format(date);
}

function parseTimeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

/** Finds today's entry in `opening_hours` using the Africa/Lagos calendar day, regardless of server timezone. */
export function getTodayHours(opening_hours: OpeningHour[], now: Date = new Date()): OpeningHour | null {
  const today = weekdayInLagos(now);
  return opening_hours.find((entry) => entry.day === today) ?? null;
}

/**
 * True when `now` falls within today's open/close window, evaluated in the
 * Africa/Lagos timezone regardless of the server's own timezone. The open
 * boundary is inclusive, the close boundary is exclusive.
 */
export function isOpenNow(opening_hours: OpeningHour[], now: Date = new Date()): boolean {
  const today = getTodayHours(opening_hours, now);
  if (!today || today.closed || !today.open || !today.close) {
    return false;
  }

  const nowMinutes = minutesInLagos(now);
  const openMinutes = parseTimeToMinutes(today.open);
  const closeMinutes = parseTimeToMinutes(today.close);

  return nowMinutes >= openMinutes && nowMinutes < closeMinutes;
}
