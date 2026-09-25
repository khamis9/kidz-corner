import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { buildRobotsTxt } from "./robots";

beforeEach(() => {
  vi.stubEnv("SITE_URL", "https://kidzcorner.ng");
});
afterEach(() => {
  vi.unstubAllEnvs();
});

describe("buildRobotsTxt", () => {
  it("allows public pages", () => {
    expect(buildRobotsTxt()).toContain("Allow: /");
  });

  it("disallows admin, api, uploads and styleguide", () => {
    const txt = buildRobotsTxt();
    expect(txt).toContain("Disallow: /admin");
    expect(txt).toContain("Disallow: /api");
    expect(txt).toContain("Disallow: /uploads");
    expect(txt).toContain("Disallow: /styleguide");
  });

  it("points to the sitemap using SITE_URL", () => {
    expect(buildRobotsTxt()).toContain("Sitemap: https://kidzcorner.ng/sitemap.xml");
  });
});
