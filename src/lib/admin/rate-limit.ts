// In-memory, per-process login rate limiter. This resets whenever the
// server restarts and is NOT shared across multiple server instances —
// fine for this single-admin, single-process deployment today, but it
// should move to a shared store (e.g. Redis, or a Supabase table) before
// running behind more than one server process.

interface Attempt {
  count: number;
  firstFailureAt: number;
}

const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_ATTEMPTS = 5;

const attempts = new Map<string, Attempt>();

function getActiveEntry(ip: string): Attempt | undefined {
  const entry = attempts.get(ip);
  if (!entry) {
    return undefined;
  }
  if (Date.now() - entry.firstFailureAt > WINDOW_MS) {
    attempts.delete(ip);
    return undefined;
  }
  return entry;
}

export function isRateLimited(ip: string): boolean {
  const entry = getActiveEntry(ip);
  return (entry?.count ?? 0) >= MAX_ATTEMPTS;
}

export function recordFailedAttempt(ip: string): void {
  const entry = getActiveEntry(ip);
  if (!entry) {
    attempts.set(ip, { count: 1, firstFailureAt: Date.now() });
    return;
  }
  entry.count += 1;
}

export function clearAttempts(ip: string): void {
  attempts.delete(ip);
}

/** Milliseconds remaining until the lockout window clears, or 0 if not locked out. */
export function getLockoutRemainingMs(ip: string): number {
  const entry = getActiveEntry(ip);
  if (!entry || entry.count < MAX_ATTEMPTS) {
    return 0;
  }
  return Math.max(0, WINDOW_MS - (Date.now() - entry.firstFailureAt));
}
