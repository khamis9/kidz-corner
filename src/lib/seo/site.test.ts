import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { getSiteUrl, absoluteUrl } from "./site";

describe("getSiteUrl", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("defaults to the local dev server when SITE_URL is unset", () => {
    vi.stubEnv("SITE_URL", "");
    expect(getSiteUrl()).toBe("http://localhost:4321");
  });

  it("uses SITE_URL when set", () => {
    vi.stubEnv("SITE_URL", "https://kidzcorner.ng");
    expect(getSiteUrl()).toBe("https://kidzcorner.ng");
  });

  it("strips a trailing slash", () => {
    vi.stubEnv("SITE_URL", "https://kidzcorner.ng/");
    expect(getSiteUrl()).toBe("https://kidzcorner.ng");
  });
});

describe("absoluteUrl", () => {
  beforeEach(() => {
    vi.stubEnv("SITE_URL", "https://kidzcorner.ng");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("joins a leading-slash path to the site origin", () => {
    expect(absoluteUrl("/about")).toBe("https://kidzcorner.ng/about");
  });

  it("adds the leading slash if missing", () => {
    expect(absoluteUrl("about")).toBe("https://kidzcorner.ng/about");
  });

  it("handles the root path", () => {
    expect(absoluteUrl("/")).toBe("https://kidzcorner.ng/");
  });
});
