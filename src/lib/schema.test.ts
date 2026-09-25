import { describe, expect, it } from "vitest";
import {
  EventSchema,
  PartyPackageSchema,
  SiteSettingsSchema,
  ToySchema,
} from "./schema";
import { seedPartyPackages, seedSettings, seedToys } from "./repo/seed-data";

describe("SiteSettingsSchema", () => {
  it("accepts the seed settings", () => {
    expect(SiteSettingsSchema.safeParse(seedSettings).success).toBe(true);
  });

  it("rejects a whatsapp_number with non-digit characters", () => {
    const result = SiteSettingsSchema.safeParse({
      ...seedSettings,
      whatsapp_number: "+234 807 783 1860",
    });
    expect(result.success).toBe(false);
  });

  it("accepts a root-relative logo_url (self-hosted asset in public/)", () => {
    const result = SiteSettingsSchema.safeParse({ ...seedSettings, logo_url: "/brand/logo.jpg" });
    expect(result.success).toBe(true);
  });

  it("accepts a fully-qualified logo_url too", () => {
    const result = SiteSettingsSchema.safeParse({
      ...seedSettings,
      logo_url: "https://cdn.example.com/logo.jpg",
    });
    expect(result.success).toBe(true);
  });

  it("rejects a logo_url that is neither a path nor a valid URL", () => {
    const result = SiteSettingsSchema.safeParse({ ...seedSettings, logo_url: "not a url" });
    expect(result.success).toBe(false);
  });
});

describe("ToySchema", () => {
  it("accepts seed toys", () => {
    for (const toy of seedToys) {
      expect(ToySchema.safeParse(toy).success).toBe(true);
    }
  });
});

describe("PartyPackageSchema", () => {
  it("allows a null price to mean 'available on request'", () => {
    const result = PartyPackageSchema.safeParse({
      id: "pkg-1",
      name: "Superhero Party",
      price: null,
      max_children: 15,
      inclusions: [],
      themes: [],
      decorations: [],
      food_options: [],
      entertainment: [],
      addons: [],
      sort_order: 0,
    });
    expect(result.success).toBe(true);
  });

  it("accepts the (empty) seed party packages array", () => {
    expect(seedPartyPackages).toEqual([]);
  });
});

describe("EventSchema", () => {
  const base = {
    id: "evt-1",
    title: "Christmas Party",
    event_date: "2026-12-24",
    start_time: "10:00",
    description: "A festive event.",
    image_url: null,
    is_published: true,
  };

  it("allows a null price to mean free or 'ask us'", () => {
    expect(EventSchema.safeParse({ ...base, price: null }).success).toBe(true);
  });

  it("accepts a numeric price", () => {
    expect(EventSchema.safeParse({ ...base, price: 5000 }).success).toBe(true);
  });
});
