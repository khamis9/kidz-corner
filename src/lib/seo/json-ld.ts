import type { Event as EventEntity, SiteSettings, Toy } from "../schema";
import { absoluteUrl } from "./site";

type JsonLdValue = string | number | boolean | JsonLdRecord | JsonLdValue[];
export type JsonLdRecord = { [key: string]: JsonLdValue | undefined };

/**
 * Drops undefined/null values and empty strings/arrays so optional fields
 * are omitted entirely from the output, never emitted as `null` or `""`
 * (search engines treat a present-but-empty property as a data quality
 * issue, not "not applicable").
 */
function prune<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined || value === null) continue;
    if (typeof value === "string" && value.trim() === "") continue;
    if (Array.isArray(value) && value.length === 0) continue;
    out[key] = value;
  }
  return out as T;
}

/** logo_url/image_url may already be a full URL (uploaded/external) or a root-relative path (seed/static asset). */
function toAbsoluteImageUrl(url: string): string {
  return /^https?:\/\//i.test(url) ? url : absoluteUrl(url);
}

/**
 * Serializes a value for embedding inside a `<script type="application/ld+json">`
 * tag. Escapes every `<` so no combination of surrounding markup and JSON
 * string content can ever be interpreted as closing the script tag early
 * (e.g. a toy description containing "</script>").
 */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

/**
 * LocalBusiness schema for Home and Contact. Built only from repo data —
 * never includes geo coordinates, aggregateRating or a price range, since
 * this business doesn't have any of those on file. `description` is
 * supplied by the caller (the page's own resolved meta description) so
 * this stays a pure data transform with no content decisions of its own.
 */
export function buildLocalBusinessSchema(settings: SiteSettings, description: string): JsonLdRecord {
  const address = prune({
    "@type": "PostalAddress",
    streetAddress: settings.address,
    addressLocality: "Lagos",
    addressCountry: "NG",
  });

  const openingHoursSpecification = settings.opening_hours
    .filter((hour): hour is typeof hour & { open: string; close: string } => !hour.closed && Boolean(hour.open) && Boolean(hour.close))
    .map((hour) =>
      prune({
        "@type": "OpeningHoursSpecification",
        dayOfWeek: `https://schema.org/${hour.day}`,
        opens: hour.open,
        closes: hour.close,
      }),
    );

  const sameAs = [settings.instagram_url, settings.facebook_url, settings.tiktok_url].filter(
    (url): url is string => Boolean(url),
  );

  const image = settings.logo_url ? toAbsoluteImageUrl(settings.logo_url) : undefined;

  return prune({
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: settings.business_name,
    description,
    url: absoluteUrl("/"),
    telephone: settings.phone,
    address,
    openingHoursSpecification,
    sameAs,
    image,
    logo: image,
  });
}

/**
 * Product schema for a toy detail page. Offers are omitted entirely when
 * `price` is 0, since that's this schema's own convention for "ask for
 * price" (see `toyPriceLabel`), not a real ₦0 price — a Product with a
 * fabricated ₦0 offer would be worse than no offer at all.
 */
export function buildProductSchema(toy: Toy): JsonLdRecord {
  const offers =
    toy.price > 0
      ? prune({
          "@type": "Offer",
          priceCurrency: "NGN",
          price: toy.price,
          availability: toy.in_stock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        })
      : undefined;

  return prune({
    "@context": "https://schema.org",
    "@type": "Product",
    name: toy.name,
    image: toy.image_url ? toAbsoluteImageUrl(toy.image_url) : undefined,
    description: toy.description,
    offers,
  });
}

/**
 * Event schema for a published, upcoming event (the caller decides which
 * events qualify — this just builds the schema for one). `startDate`
 * carries an explicit Africa/Lagos (+01:00, no DST) offset so it's
 * unambiguous regardless of where it's read. Unlike toys, `price: null`
 * is this schema's own "free / ask us" — a real event priced at exactly
 * ₦0 is not something the data model represents, so an offer is included
 * whenever `price` is not null, even if it were 0.
 */
export function buildEventSchema(event: EventEntity, settings: SiteSettings): JsonLdRecord {
  const offers =
    event.price !== null
      ? prune({
          "@type": "Offer",
          priceCurrency: "NGN",
          price: event.price,
        })
      : undefined;

  const location = prune({
    "@type": "Place",
    name: settings.business_name,
    address: prune({
      "@type": "PostalAddress",
      streetAddress: settings.address,
      addressLocality: "Lagos",
      addressCountry: "NG",
    }),
  });

  return prune({
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    startDate: `${event.event_date}T${event.start_time}:00+01:00`,
    description: event.description,
    image: event.image_url ? toAbsoluteImageUrl(event.image_url) : undefined,
    location,
    offers,
  });
}

/** BreadcrumbList for shop product pages. `url` entries are site-relative paths, resolved to absolute here. */
export function buildBreadcrumbSchema(items: { name: string; url: string }[]): JsonLdRecord {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.url),
    })),
  };
}
