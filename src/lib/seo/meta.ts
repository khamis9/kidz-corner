import type { SiteSettings } from "../schema";

/**
 * Hand-authored <title>/description defaults for every public page, built
 * only from facts already established elsewhere in this codebase (indoor
 * playground, soft play, activity room, toy shop, birthday parties, Lagos,
 * Oniru Road, Tuesday-to-Sunday hours). Titles stay under ~60 characters,
 * descriptions sit between 120 and 160 (enforced in meta.test.ts) — no
 * invented capacities, awards, ratings or certifications.
 *
 * Home is the only page with an owner-editable override (SiteSettings.seo_title_home /
 * seo_description_home, edited in /admin/settings); every other page's
 * copy is fixed since it isn't exposed to the owner as a setting.
 */

export const HOME_TITLE = "Kidz Corner: Indoor Playground & Toy Shop in Lagos";
export const HOME_DESCRIPTION =
  "Kidz Corner is an indoor playground and activity room in Lagos with a toy shop and birthday parties. Open Tuesday to Sunday on Oniru Road.";

export const ABOUT_TITLE = "About Kidz Corner | Indoor Playground in Lagos";
export const ABOUT_DESCRIPTION =
  "Meet Kidz Corner, an indoor playground and kids activity room on Oniru Road, Lagos, with a toy shop and birthday party packages for families.";

export const PLAY_AND_PRICES_TITLE = "Play & Prices | Kidz Corner Lagos";
export const PLAY_AND_PRICES_DESCRIPTION =
  "Clear, upfront pricing for indoor playground time, activity room sessions and kids activities in Lagos at Kidz Corner on Oniru Road.";

export const SHOP_TITLE = "Toy Shop | Kidz Corner Lagos";
export const SHOP_DESCRIPTION =
  "Browse toys for kids of all ages at Kidz Corner, an indoor playground and toy shop in Lagos. Order on WhatsApp, no online payment needed.";

export const PARTIES_TITLE = "Birthday Parties | Kidz Corner Party Venue Lagos";
export const PARTIES_DESCRIPTION =
  "Kidz Corner is a birthday party venue in Lagos with packages for indoor playground and activity room time. Message us on WhatsApp to book.";

export const EVENTS_TITLE = "Events | Kids Activities at Kidz Corner Lagos";
export const EVENTS_DESCRIPTION =
  "See upcoming kids activities and events at Kidz Corner, an indoor playground in Lagos, plus recent past events on Oniru Road.";

export const GALLERY_TITLE = "Gallery | Kidz Corner Indoor Playground Lagos";
export const GALLERY_DESCRIPTION =
  "Photos from Kidz Corner: our indoor playground, activity room, toy shop and birthday parties in Lagos, right on Oniru Road.";

export const CONTACT_TITLE = "Contact Kidz Corner | Kids Playground Lagos";
export const CONTACT_DESCRIPTION =
  "Get in touch with Kidz Corner, a kids playground in Lagos on Oniru Road: phone, WhatsApp, address and opening hours, Tuesday to Sunday.";

/** Home's <title>, using the owner's override when they've set one. */
export function buildHomeTitle(settings: SiteSettings): string {
  return settings.seo_title_home?.trim() || HOME_TITLE;
}

/** Home's meta description, using the owner's override when they've set one. */
export function buildHomeDescription(settings: SiteSettings): string {
  return settings.seo_description_home?.trim() || HOME_DESCRIPTION;
}
