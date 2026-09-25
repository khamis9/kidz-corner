import type { OpeningHour } from "../schema";

const TIME_PATTERN = /^([01][0-9]|2[0-3]):([0-5][0-9])$/;

export interface OpeningHourError {
  day: string;
  message: string;
}

function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

/**
 * Validates one day's row from the settings "Opening hours" form: closed
 * days need no times, open days need a valid HH:mm open and close time
 * with close strictly after open.
 */
export function validateOpeningHour(row: OpeningHour): OpeningHourError | null {
  if (row.closed) return null;

  if (!row.open || !TIME_PATTERN.test(row.open)) {
    return { day: row.day, message: `${row.day}: please enter a valid opening time (e.g. 09:00).` };
  }
  if (!row.close || !TIME_PATTERN.test(row.close)) {
    return { day: row.day, message: `${row.day}: please enter a valid closing time (e.g. 18:00).` };
  }
  if (toMinutes(row.close) <= toMinutes(row.open)) {
    return { day: row.day, message: `${row.day}: closing time must be after opening time.` };
  }
  return null;
}

/** Validates a full week; returns one error per invalid day, in order. */
export function validateOpeningHours(rows: OpeningHour[]): OpeningHourError[] {
  return rows.map(validateOpeningHour).filter((error): error is OpeningHourError => error !== null);
}
