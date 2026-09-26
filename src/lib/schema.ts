import { z } from "zod";
import { isValidDirectionsUrl } from "./admin/directions";

/**
 * An image reference: either a root-relative path to a self-hosted asset
 * (e.g. "/brand/logo.jpg", served from public/) or a fully-qualified
 * external URL. Plain z.url() rejects relative paths outright, but most
 * real images here live in public/, not on an external host.
 */
const imagePathSchema = z.string().refine(
  (value) => value.startsWith("/") || z.url().safeParse(value).success,
  { message: "must be a root-relative path (e.g. /brand/logo.jpg) or a full URL" },
);

/** A Google Maps "Share" link — see isValidDirectionsUrl for the accepted hosts. */
const directionsUrlSchema = z.url().refine(isValidDirectionsUrl, {
  message: "must be a Google Maps link (google.com/maps, maps.app.goo.gl, or goo.gl)",
});

const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export const OpeningHourSchema = z.object({
  day: z.enum(WEEKDAYS),
  open: z.string().nullable(),
  close: z.string().nullable(),
  closed: z.boolean(),
});
export type OpeningHour = z.infer<typeof OpeningHourSchema>;

export const AboutHighlightSchema = z.object({
  title: z.string().min(1),
  text: z.string().min(1),
});
export type AboutHighlight = z.infer<typeof AboutHighlightSchema>;

export const FeaturedActivitySchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  image_url: imagePathSchema.nullable(),
});
export type FeaturedActivity = z.infer<typeof FeaturedActivitySchema>;

export const SiteSettingsSchema = z.object({
  business_name: z.string().min(1),
  tagline: z.string().min(1),
  logo_url: imagePathSchema.nullable(),
  whatsapp_number: z
    .string()
    .regex(/^[0-9]{10,15}$/, "must be digits only, international format (e.g. 2348012345678)"),
  phone: z.string().min(1),
  email: z.email().nullable(),
  address: z.string().min(1),
  maps_embed_url: z.url().nullable(),
  directions_url: directionsUrlSchema.nullable(),
  landmarks: z.string().nullable(),
  parking_info: z.string().nullable(),
  opening_hours: z.array(OpeningHourSchema),
  instagram_url: z.url().nullable(),
  facebook_url: z.url().nullable(),
  tiktok_url: z.url().nullable(),
  hero_headline: z.string().min(1),
  hero_subtext: z.string().min(1),
  hero_image_url: imagePathSchema.nullable(),
  about_text: z.string().min(1),
  about_image_url: imagePathSchema.nullable(),
  about_highlights: z.array(AboutHighlightSchema),
  featured_activities: z.array(FeaturedActivitySchema),
  /** Owner override for Home's <title>. Falls back to the built-in default when null. */
  seo_title_home: z.string().nullable(),
  /** Owner override for Home's meta description. Falls back to the built-in default when null. */
  seo_description_home: z.string().nullable(),
});
export type SiteSettings = z.infer<typeof SiteSettingsSchema>;

export const PlayPricingSchema = z.object({
  id: z.string(),
  group: z.string().min(1),
  group_description: z.string().min(1),
  label: z.string().min(1),
  price: z.number().int().nonnegative(),
  sort_order: z.number().int(),
});
export type PlayPricing = z.infer<typeof PlayPricingSchema>;

export const ToyCategorySchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  slug: z.string().min(1),
  sort_order: z.number().int(),
});
export type ToyCategory = z.infer<typeof ToyCategorySchema>;

export const ToySchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  slug: z.string().min(1),
  category_id: z.string(),
  image_url: imagePathSchema.nullable(),
  /**
   * Extra photos beyond the primary `image_url` (which stays the shop
   * grid/card image, unchanged) — shown only on the product detail page's
   * thumbnail strip and lightbox. Order is array order, no separate
   * sort_order per item needed (same convention as PartyPackage's
   * inclusions/themes/etc. below). Does not include image_url itself.
   */
  toy_images: z.array(imagePathSchema),
  price: z.number().int().nonnegative(),
  age_range: z.string().min(1),
  description: z.string().min(1),
  in_stock: z.boolean(),
  featured: z.boolean(),
  is_sample: z.boolean(),
  sort_order: z.number().int(),
});
export type Toy = z.infer<typeof ToySchema>;

export const PartyPackageSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  price: z.number().int().nonnegative().nullable(),
  max_children: z.number().int().positive().nullable(),
  inclusions: z.array(z.string()),
  themes: z.array(z.string()),
  decorations: z.array(z.string()),
  food_options: z.array(z.string()),
  entertainment: z.array(z.string()),
  addons: z.array(z.string()),
  sort_order: z.number().int(),
});
export type PartyPackage = z.infer<typeof PartyPackageSchema>;

export const EventSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  event_date: z.string(),
  start_time: z.string(),
  description: z.string().min(1),
  price: z.number().int().nonnegative().nullable(),
  image_url: imagePathSchema.nullable(),
  is_published: z.boolean(),
});
export type Event = z.infer<typeof EventSchema>;

export const GalleryImageSchema = z.object({
  id: z.string(),
  image_url: imagePathSchema.nullable(),
  caption: z.string().nullable(),
  category: z.string().nullable(),
  sort_order: z.number().int(),
});
export type GalleryImage = z.infer<typeof GalleryImageSchema>;

export const ReviewSchema = z.object({
  id: z.string(),
  author: z.string().min(1),
  text: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  is_published: z.boolean(),
});
export type Review = z.infer<typeof ReviewSchema>;
