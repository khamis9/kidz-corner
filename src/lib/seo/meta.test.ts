import { describe, expect, it } from "vitest";
import * as meta from "./meta";
import { buildHomeTitle, buildHomeDescription } from "./meta";
import type { SiteSettings } from "../schema";

const TITLES = [
  meta.HOME_TITLE,
  meta.ABOUT_TITLE,
  meta.PLAY_AND_PRICES_TITLE,
  meta.SHOP_TITLE,
  meta.PARTIES_TITLE,
  meta.EVENTS_TITLE,
  meta.GALLERY_TITLE,
  meta.CONTACT_TITLE,
];

const DESCRIPTIONS = [
  meta.HOME_DESCRIPTION,
  meta.ABOUT_DESCRIPTION,
  meta.PLAY_AND_PRICES_DESCRIPTION,
  meta.SHOP_DESCRIPTION,
  meta.PARTIES_DESCRIPTION,
  meta.EVENTS_DESCRIPTION,
  meta.GALLERY_DESCRIPTION,
  meta.CONTACT_DESCRIPTION,
];

describe("hand-authored page titles", () => {
  it.each(TITLES)("stays under ~60 characters: %s", (title) => {
    expect(title.length).toBeLessThanOrEqual(60);
  });
});

describe("hand-authored page descriptions", () => {
  it.each(DESCRIPTIONS)("is between 120 and 160 characters: %s", (description) => {
    expect(description.length).toBeGreaterThanOrEqual(120);
    expect(description.length).toBeLessThanOrEqual(160);
  });
});

describe("target search phrases appear naturally somewhere in the site's metadata", () => {
  const haystack = [...TITLES, ...DESCRIPTIONS].join(" ").toLowerCase();

  it("covers indoor playground + Lagos", () => {
    expect(haystack).toContain("indoor playground");
    expect(haystack).toContain("lagos");
  });

  it("covers kids playground + Lagos", () => {
    expect(haystack).toContain("kids playground");
  });

  it("covers kids activities + Lagos", () => {
    expect(haystack).toContain("kids activities");
  });

  it("covers birthday party venue + Lagos", () => {
    expect(haystack).toContain("birthday party venue");
  });

  it("never invents capacities, awards, ratings or certifications", () => {
    for (const bad of ["award", "rating", "certifi", "capacity", "#1", "best in lagos", "top-rated"]) {
      expect(haystack).not.toContain(bad);
    }
  });
});

const baseSettings = {
  seo_title_home: null,
  seo_description_home: null,
} as Pick<SiteSettings, "seo_title_home" | "seo_description_home">;

describe("buildHomeTitle / buildHomeDescription", () => {
  it("falls back to the default when no override is set", () => {
    expect(buildHomeTitle(baseSettings as SiteSettings)).toBe(meta.HOME_TITLE);
    expect(buildHomeDescription(baseSettings as SiteSettings)).toBe(meta.HOME_DESCRIPTION);
  });

  it("uses the owner's override when set", () => {
    const settings = { ...baseSettings, seo_title_home: "Custom Title", seo_description_home: "Custom description." } as SiteSettings;
    expect(buildHomeTitle(settings)).toBe("Custom Title");
    expect(buildHomeDescription(settings)).toBe("Custom description.");
  });

  it("falls back when the override is an empty/whitespace string", () => {
    const settings = { ...baseSettings, seo_title_home: "   ", seo_description_home: "" } as SiteSettings;
    expect(buildHomeTitle(settings)).toBe(meta.HOME_TITLE);
    expect(buildHomeDescription(settings)).toBe(meta.HOME_DESCRIPTION);
  });
});
