import { describe, expect, it } from "vitest";
import { isAdminArea, isProtectedPath, isSameOrigin, isStateChangingMethod, safeNextPath } from "./middleware-helpers";

describe("isProtectedPath", () => {
  it("protects the admin dashboard and sub-pages", () => {
    expect(isProtectedPath("/admin")).toBe(true);
    expect(isProtectedPath("/admin/toys")).toBe(true);
    expect(isProtectedPath("/admin/settings")).toBe(true);
  });

  it("does not protect the login page", () => {
    expect(isProtectedPath("/admin/login")).toBe(false);
    expect(isProtectedPath("/admin/login/")).toBe(false);
  });

  it("protects every /api/admin route, with no login exception", () => {
    expect(isProtectedPath("/api/admin")).toBe(true);
    expect(isProtectedPath("/api/admin/toys")).toBe(true);
  });

  it("does not protect public routes", () => {
    expect(isProtectedPath("/")).toBe(false);
    expect(isProtectedPath("/shop")).toBe(false);
    expect(isProtectedPath("/administrator")).toBe(false);
  });
});

describe("isAdminArea", () => {
  it("matches /admin and /api/admin including the login page", () => {
    expect(isAdminArea("/admin/login")).toBe(true);
    expect(isAdminArea("/admin/toys")).toBe(true);
    expect(isAdminArea("/api/admin/toys")).toBe(true);
  });

  it("does not match public routes or lookalikes", () => {
    expect(isAdminArea("/")).toBe(false);
    expect(isAdminArea("/administrator")).toBe(false);
  });
});

describe("isStateChangingMethod", () => {
  it("flags POST/PUT/PATCH/DELETE", () => {
    expect(isStateChangingMethod("POST")).toBe(true);
    expect(isStateChangingMethod("put")).toBe(true);
    expect(isStateChangingMethod("PATCH")).toBe(true);
    expect(isStateChangingMethod("delete")).toBe(true);
  });

  it("does not flag GET/HEAD/OPTIONS", () => {
    expect(isStateChangingMethod("GET")).toBe(false);
    expect(isStateChangingMethod("HEAD")).toBe(false);
    expect(isStateChangingMethod("OPTIONS")).toBe(false);
  });
});

describe("safeNextPath", () => {
  it("allows a plain relative admin path", () => {
    expect(safeNextPath("/admin/toys")).toBe("/admin/toys");
  });

  it("preserves query strings and hashes on an allowed path", () => {
    expect(safeNextPath("/admin/toys?page=2")).toBe("/admin/toys?page=2");
  });

  it("falls back to /admin for a missing value", () => {
    expect(safeNextPath(null)).toBe("/admin");
    expect(safeNextPath(undefined)).toBe("/admin");
    expect(safeNextPath("")).toBe("/admin");
  });

  it("rejects a protocol-relative open redirect", () => {
    expect(safeNextPath("//evil.com")).toBe("/admin");
  });

  it("rejects an absolute URL with a scheme", () => {
    expect(safeNextPath("https://evil.com")).toBe("/admin");
    expect(safeNextPath("http://evil.com/admin")).toBe("/admin");
  });

  it("rejects a backslash-based open redirect", () => {
    expect(safeNextPath("/\\evil.com")).toBe("/admin");
    expect(safeNextPath("\\\\evil.com")).toBe("/admin");
  });

  it("rejects a javascript: URL", () => {
    expect(safeNextPath("javascript:alert(1)")).toBe("/admin");
  });

  it("rejects a path that doesn't start with a slash", () => {
    expect(safeNextPath("admin/toys")).toBe("/admin");
  });
});

describe("isSameOrigin", () => {
  const siteOrigin = "https://kidzcorner.example";

  it("accepts a matching Origin header", () => {
    expect(isSameOrigin("https://kidzcorner.example", siteOrigin)).toBe(true);
  });

  it("accepts a matching Referer header (with a path)", () => {
    expect(isSameOrigin("https://kidzcorner.example/admin/toys", siteOrigin)).toBe(true);
  });

  it("rejects a different host", () => {
    expect(isSameOrigin("https://evil.com", siteOrigin)).toBe(false);
  });

  it("rejects a different port on the same hostname", () => {
    expect(isSameOrigin("https://kidzcorner.example:8443", siteOrigin)).toBe(false);
  });

  it("rejects a missing header", () => {
    expect(isSameOrigin(null, siteOrigin)).toBe(false);
    expect(isSameOrigin(undefined, siteOrigin)).toBe(false);
  });

  it("rejects a malformed header", () => {
    expect(isSameOrigin("not a url", siteOrigin)).toBe(false);
  });
});
