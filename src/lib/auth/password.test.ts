import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./password";

describe("hashPassword / verifyPassword", () => {
  it("verifies the correct password against its own hash", () => {
    const hash = hashPassword("correct-horse-battery-staple");
    expect(verifyPassword("correct-horse-battery-staple", hash)).toBe(true);
  });

  it("rejects an incorrect password", () => {
    const hash = hashPassword("correct-horse-battery-staple");
    expect(verifyPassword("wrong-password", hash)).toBe(false);
  });

  it("produces a self-describing scrypt:N:r:p:salt:hash string", () => {
    const hash = hashPassword("anything");
    const parts = hash.split(":");
    expect(parts).toHaveLength(6);
    expect(parts[0]).toBe("scrypt");
  });

  it("never uses '$' in the hash string (it gets corrupted by .env $VAR expansion)", () => {
    const hash = hashPassword("anything");
    expect(hash).not.toContain("$");
  });

  it("never embeds the plain password in the hash string", () => {
    const password = "super-secret-plain-text";
    const hash = hashPassword(password);
    expect(hash).not.toContain(password);
  });

  it("produces a different salt (and hash) on every call", () => {
    const a = hashPassword("same-password");
    const b = hashPassword("same-password");
    expect(a).not.toBe(b);
  });

  it("survives a round trip through an .env-style $VAR expansion pass unscathed", () => {
    // Regression test: a "$"-delimited, standard-base64 hash (this
    // project's original format) gets silently truncated by Vite's .env
    // loader, which performs shell-style $VAR expansion on values. This
    // hash format must not contain "$", so simulating that expansion
    // (stripping anything that looks like $identifier) must be a no-op.
    const hash = hashPassword("anything");
    const afterFakeExpansion = hash.replace(/\$\{?[a-zA-Z_][a-zA-Z0-9_]*\}?/g, "");
    expect(afterFakeExpansion).toBe(hash);
  });

  it("rejects a malformed hash string", () => {
    expect(verifyPassword("anything", "not-a-valid-hash")).toBe(false);
    expect(verifyPassword("anything", "scrypt:only:four:parts")).toBe(false);
    expect(verifyPassword("anything", "bcrypt:16384:8:1:c2FsdA:aGFzaA")).toBe(false);
  });

  it("rejects a hash with non-numeric scrypt parameters", () => {
    expect(verifyPassword("anything", "scrypt:N:8:1:c2FsdA:aGFzaA")).toBe(false);
  });
});
