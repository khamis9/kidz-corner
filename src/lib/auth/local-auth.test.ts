import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { localAuth } from "./local-auth";
import { hashPassword } from "./password";
import { AuthNotConfiguredError } from "./types";

const TEST_PASSWORD = "correct-horse-battery-staple";
const TEST_SECRET = "a".repeat(32);

// local-auth.ts reads import.meta.env (not process.env) — that's how
// Astro/Vite expose non-PUBLIC_ env vars to server code, and it's what a
// running `astro dev`/`astro preview` process actually populates from
// .env. vi.stubEnv sets both import.meta.env and process.env together,
// which is what lets these tests exercise the real code path.
beforeEach(() => {
  vi.stubEnv("ADMIN_PASSWORD_HASH", hashPassword(TEST_PASSWORD));
  vi.stubEnv("SESSION_SECRET", TEST_SECRET);
  vi.stubEnv("ADMIN_EMAIL", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("verifyLogin", () => {
  it("returns a session for the correct password", async () => {
    const session = await localAuth.verifyLogin({ password: TEST_PASSWORD });
    expect(session).not.toBeNull();
    expect(session?.userId).toBe("admin");
    expect(session?.expiresAt).toBeGreaterThan(Date.now());
  });

  it("returns null for an incorrect password", async () => {
    const session = await localAuth.verifyLogin({ password: "wrong-password" });
    expect(session).toBeNull();
  });

  it("includes ADMIN_EMAIL in the session when set", async () => {
    vi.stubEnv("ADMIN_EMAIL", "owner@example.com");
    const session = await localAuth.verifyLogin({ password: TEST_PASSWORD });
    expect(session?.email).toBe("owner@example.com");
  });

  it("throws AuthNotConfiguredError when ADMIN_PASSWORD_HASH is missing", async () => {
    vi.stubEnv("ADMIN_PASSWORD_HASH", "");
    await expect(localAuth.verifyLogin({ password: TEST_PASSWORD })).rejects.toThrow(AuthNotConfiguredError);
  });

  it("throws AuthNotConfiguredError when SESSION_SECRET is missing", async () => {
    vi.stubEnv("SESSION_SECRET", "");
    await expect(localAuth.verifyLogin({ password: TEST_PASSWORD })).rejects.toThrow(AuthNotConfiguredError);
  });

  it("throws AuthNotConfiguredError when SESSION_SECRET is too short", async () => {
    vi.stubEnv("SESSION_SECRET", "too-short");
    await expect(localAuth.verifyLogin({ password: TEST_PASSWORD })).rejects.toThrow(AuthNotConfiguredError);
  });
});

describe("createSessionToken / readSession", () => {
  it("round-trips a session", async () => {
    const session = await localAuth.verifyLogin({ password: TEST_PASSWORD });
    const token = await localAuth.createSessionToken(session!);
    const read = await localAuth.readSession(token);
    expect(read).toEqual(session);
  });

  it("rejects a tampered token (payload modified after signing)", async () => {
    const session = await localAuth.verifyLogin({ password: TEST_PASSWORD });
    const token = await localAuth.createSessionToken(session!);
    const [, signature] = token.split(".");
    const tamperedPayload = Buffer.from(JSON.stringify({ userId: "attacker", expiresAt: Date.now() + 999999 }), "utf-8").toString(
      "base64url",
    );
    const tamperedToken = `${tamperedPayload}.${signature}`;
    expect(await localAuth.readSession(tamperedToken)).toBeNull();
  });

  it("rejects an expired token", async () => {
    const expiredSession = { userId: "admin", expiresAt: Date.now() - 1000 };
    const token = await localAuth.createSessionToken(expiredSession);
    expect(await localAuth.readSession(token)).toBeNull();
  });

  it("rejects a token signed with a different secret", async () => {
    const session = await localAuth.verifyLogin({ password: TEST_PASSWORD });
    const token = await localAuth.createSessionToken(session!);

    vi.stubEnv("SESSION_SECRET", "b".repeat(32));
    expect(await localAuth.readSession(token)).toBeNull();
  });

  it("rejects a malformed token", async () => {
    expect(await localAuth.readSession("not-a-token")).toBeNull();
    expect(await localAuth.readSession("")).toBeNull();
    expect(await localAuth.readSession("a.b.c")).toBeNull();
  });

  it("returns null (not a throw) when reading a session while unconfigured", async () => {
    const session = await localAuth.verifyLogin({ password: TEST_PASSWORD });
    const token = await localAuth.createSessionToken(session!);
    vi.stubEnv("SESSION_SECRET", "");
    expect(await localAuth.readSession(token)).toBeNull();
  });
});
