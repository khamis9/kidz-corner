import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearAttempts, getLockoutRemainingMs, isRateLimited, recordFailedAttempt } from "./rate-limit";

const IP = "203.0.113.1";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
  clearAttempts(IP);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("rate limiting", () => {
  it("is not rate limited before any failures", () => {
    expect(isRateLimited(IP)).toBe(false);
  });

  it("is not rate limited under the threshold", () => {
    for (let i = 0; i < 4; i++) recordFailedAttempt(IP);
    expect(isRateLimited(IP)).toBe(false);
  });

  it("locks out after 5 failures within the window", () => {
    for (let i = 0; i < 5; i++) recordFailedAttempt(IP);
    expect(isRateLimited(IP)).toBe(true);
  });

  it("reports remaining lockout time once locked out", () => {
    for (let i = 0; i < 5; i++) recordFailedAttempt(IP);
    const remaining = getLockoutRemainingMs(IP);
    expect(remaining).toBeGreaterThan(0);
    expect(remaining).toBeLessThanOrEqual(15 * 60 * 1000);
  });

  it("clears the lockout after the 15 minute window elapses", () => {
    for (let i = 0; i < 5; i++) recordFailedAttempt(IP);
    expect(isRateLimited(IP)).toBe(true);

    vi.advanceTimersByTime(15 * 60 * 1000 + 1);
    expect(isRateLimited(IP)).toBe(false);
    expect(getLockoutRemainingMs(IP)).toBe(0);
  });

  it("tracks separate IPs independently", () => {
    for (let i = 0; i < 5; i++) recordFailedAttempt(IP);
    expect(isRateLimited("198.51.100.7")).toBe(false);
  });

  it("clearAttempts resets the counter (e.g. after a successful login)", () => {
    for (let i = 0; i < 5; i++) recordFailedAttempt(IP);
    expect(isRateLimited(IP)).toBe(true);
    clearAttempts(IP);
    expect(isRateLimited(IP)).toBe(false);
  });
});
