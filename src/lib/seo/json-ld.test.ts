import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import {
  buildLocalBusinessSchema,
  buildProductSchema,
  buildEventSchema,
  buildBreadcrumbSchema,
  serializeJsonLd,
} from "./json-ld";
import type { SiteSettings, Toy, Event as EventEntity, OpeningHour } from "../schema";

const openingHours: OpeningHour[] = [
  { day: "Monday", open: null, close: null, closed: true },
  { day: "Tuesday", open: "09:00", close: "19:00", closed: false },
  { day: "Wednesday", open: "09:00", close: "19:00", closed: false },
  { day: "Thursday", open: "09:00", close: "19:00", closed: false },
  { day: "Friday", open: "09:00", close: "19:00", closed: false },
  { day: "Saturday", open: "09:00", close: "19:00", closed: false },
  { day: "Sunday", open: "09:00", close: "19:00", closed: false },
];

const baseSettings: SiteSettings = {
  business_name: "Kidz Corner",
  tagline: "Making Memories",
  logo_url: "/brand/logo.jpg",
  whatsapp_number: "2348077831860",
  phone: "+234 807 783 1860",
  email: null,
  address: "Plot 15 Chief Yesufu Abiodun, Oniru Road, Lagos",
  maps_embed_url: null,
  directions_url: null,
  landmarks: null,
  parking_info: null,
  opening_hours: openingHours,
  instagram_url: "https://www.instagram.com/kidzcorner_ng",
  facebook_url: null,
  tiktok_url: null,
  hero_headline: "Play, Learn, Create & Celebrate!",
  hero_subtext: "Come play.",
  hero_image_url: null,
  about_text: "About us.",
  about_image_url: null,
  about_highlights: [],
  featured_activities: [],
  seo_title_home: null,
  seo_description_home: null,
};

describe("buildLocalBusinessSchema", () => {
  beforeEachStub();

  it("includes the core required fields", () => {
    const schema = buildLocalBusinessSchema(baseSettings, "An indoor playground in Lagos.");
    expect(schema["@type"]).toBe("LocalBusiness");
    expect(schema.name).toBe("Kidz Corner");
    expect(schema.description).toBe("An indoor playground in Lagos.");
    expect(schema.url).toBe("https://kidzcorner.ng/");
    expect(schema.telephone).toBe("+234 807 783 1860");
  });

  it("builds a PostalAddress with Lagos/NG hardcoded", () => {
    const schema = buildLocalBusinessSchema(baseSettings, "d");
    expect(schema.address).toEqual({
      "@type": "PostalAddress",
      streetAddress: "Plot 15 Chief Yesufu Abiodun, Oniru Road, Lagos",
      addressLocality: "Lagos",
      addressCountry: "NG",
    });
  });

  it("omits Monday from openingHoursSpecification since it's closed", () => {
    const schema = buildLocalBusinessSchema(baseSettings, "d");
    const days = (schema.openingHoursSpecification as { dayOfWeek: string }[]).map((h) => h.dayOfWeek);
    expect(days).not.toContain("https://schema.org/Monday");
    expect(days).toContain("https://schema.org/Tuesday");
    expect(days).toHaveLength(6);
  });

  it("includes only the set social links in sameAs", () => {
    const schema = buildLocalBusinessSchema(baseSettings, "d");
    expect(schema.sameAs).toEqual(["https://www.instagram.com/kidzcorner_ng"]);
  });

  it("omits sameAs entirely when no social links are set", () => {
    const schema = buildLocalBusinessSchema({ ...baseSettings, instagram_url: null }, "d");
    expect(schema.sameAs).toBeUndefined();
  });

  it("never includes geo, aggregateRating or priceRange", () => {
    const schema = buildLocalBusinessSchema(baseSettings, "d");
    expect(schema.geo).toBeUndefined();
    expect(schema.aggregateRating).toBeUndefined();
    expect(schema.priceRange).toBeUndefined();
  });

  it("resolves a root-relative logo to an absolute URL for image and logo", () => {
    const schema = buildLocalBusinessSchema(baseSettings, "d");
    expect(schema.image).toBe("https://kidzcorner.ng/brand/logo.jpg");
    expect(schema.logo).toBe("https://kidzcorner.ng/brand/logo.jpg");
  });

  it("omits image/logo entirely when no logo is set, never null", () => {
    const schema = buildLocalBusinessSchema({ ...baseSettings, logo_url: null }, "d");
    expect(schema.image).toBeUndefined();
    expect(schema.logo).toBeUndefined();
    expect("image" in schema).toBe(false);
  });

  it("passes an already-absolute logo URL through unchanged", () => {
    const schema = buildLocalBusinessSchema({ ...baseSettings, logo_url: "https://cdn.example.com/logo.png" }, "d");
    expect(schema.image).toBe("https://cdn.example.com/logo.png");
  });
});

const baseToy: Toy = {
  id: "toy-1",
  name: "LEGO Duplo Farm",
  slug: "lego-duplo-farm",
  category_id: "cat-1",
  image_url: "/uploads/toys/abc.webp",
  toy_images: [],
  price: 5000,
  age_range: "3-6",
  description: "A fun farm set.",
  in_stock: true,
  featured: false,
  is_sample: false,
  sort_order: 0,
};

describe("buildProductSchema", () => {
  beforeEachStub();

  it("includes an offer with NGN currency and InStock availability", () => {
    const schema = buildProductSchema(baseToy);
    expect(schema.offers).toEqual({
      "@type": "Offer",
      priceCurrency: "NGN",
      price: 5000,
      availability: "https://schema.org/InStock",
    });
  });

  it("uses OutOfStock availability when the toy is out of stock", () => {
    const schema = buildProductSchema({ ...baseToy, in_stock: false });
    expect((schema.offers as { availability: string }).availability).toBe("https://schema.org/OutOfStock");
  });

  it("omits offers entirely for a 0-price toy (ask for price)", () => {
    const schema = buildProductSchema({ ...baseToy, price: 0 });
    expect(schema.offers).toBeUndefined();
    expect("offers" in schema).toBe(false);
  });

  it("omits image when the toy has none", () => {
    const schema = buildProductSchema({ ...baseToy, image_url: null });
    expect(schema.image).toBeUndefined();
  });

  it("safely serializes special characters, escaping </script> sequences", () => {
    const schema = buildProductSchema({ ...baseToy, description: 'Contains </script><script>alert(1)</script> and "quotes".' });
    const serialized = serializeJsonLd(schema);
    expect(serialized).not.toContain("</script>");
    expect(serialized).toContain("\\u003c/script>");
    // Round-trips back to the original string once un-escaped by a JSON parser reading it out of the DOM.
    expect(JSON.parse(serialized.replace(/\\u003c/g, "<")).description).toContain("</script>");
  });
});

const baseEvent: EventEntity = {
  id: "event-1",
  title: "Superhero Day",
  event_date: "2026-03-05",
  start_time: "14:00",
  description: "A superhero themed play day.",
  price: 5000,
  image_url: "/uploads/events/abc.webp",
  is_published: true,
};

describe("buildEventSchema", () => {
  beforeEachStub();

  it("builds startDate with the Africa/Lagos +01:00 offset", () => {
    const schema = buildEventSchema(baseEvent, baseSettings);
    expect(schema.startDate).toBe("2026-03-05T14:00:00+01:00");
  });

  it("includes an offer when price is set", () => {
    const schema = buildEventSchema(baseEvent, baseSettings);
    expect(schema.offers).toEqual({ "@type": "Offer", priceCurrency: "NGN", price: 5000 });
  });

  it("includes an offer even for a genuine 0 price (unlike toys)", () => {
    const schema = buildEventSchema({ ...baseEvent, price: 0 }, baseSettings);
    expect(schema.offers).toEqual({ "@type": "Offer", priceCurrency: "NGN", price: 0 });
  });

  it("omits offers when price is null (free / ask us)", () => {
    const schema = buildEventSchema({ ...baseEvent, price: null }, baseSettings);
    expect(schema.offers).toBeUndefined();
  });

  it("builds location from the business address", () => {
    const schema = buildEventSchema(baseEvent, baseSettings);
    expect(schema.location).toEqual({
      "@type": "Place",
      name: "Kidz Corner",
      address: {
        "@type": "PostalAddress",
        streetAddress: "Plot 15 Chief Yesufu Abiodun, Oniru Road, Lagos",
        addressLocality: "Lagos",
        addressCountry: "NG",
      },
    });
  });
});

describe("buildBreadcrumbSchema", () => {
  beforeEachStub();

  it("builds a positioned ItemList with absolute URLs", () => {
    const schema = buildBreadcrumbSchema([
      { name: "Toy Shop", url: "/shop" },
      { name: "LEGO Duplo Farm", url: "/shop/lego-duplo-farm" },
    ]);
    expect(schema.itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "Toy Shop", item: "https://kidzcorner.ng/shop" },
      { "@type": "ListItem", position: 2, name: "LEGO Duplo Farm", item: "https://kidzcorner.ng/shop/lego-duplo-farm" },
    ]);
  });
});

describe("serializeJsonLd", () => {
  it("escapes every < character", () => {
    expect(serializeJsonLd({ a: "<b>" })).toBe('{"a":"\\u003cb>"}');
  });
});

function beforeEachStub() {
  // vi.stubEnv must run before each test in this file needs SITE_URL; using
  // a shared beforeEach here keeps every describe block above consistent.
  beforeEach(() => {
    vi.stubEnv("SITE_URL", "https://kidzcorner.ng");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });
}
