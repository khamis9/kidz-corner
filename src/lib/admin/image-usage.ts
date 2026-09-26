import { repo } from "../repo";

export interface ImageUsageExclusions {
  eventId?: string;
  galleryImageId?: string;
  toyId?: string;
}

/**
 * True if `url` is still referenced by any toy, event, gallery photo, or
 * site settings image field — used before actually deleting a managed
 * upload, since a duplicated toy/event intentionally shares one file
 * across two records. Pass the record you're about to change/delete in
 * `exclude` so it doesn't count as its own "still in use" reference.
 */
export async function isImageStillInUse(url: string, exclude: ImageUsageExclusions = {}): Promise<boolean> {
  const [toys, events, gallery, settings] = await Promise.all([
    repo.listToys(),
    repo.listEvents(),
    repo.listGalleryImages(),
    repo.getSettings(),
  ]);

  if (toys.some((toy) => toy.id !== exclude.toyId && toy.image_url === url)) return true;
  if (toys.some((toy) => toy.id !== exclude.toyId && toy.toy_images.includes(url))) return true;
  if (events.some((event) => event.id !== exclude.eventId && event.image_url === url)) return true;
  if (gallery.some((image) => image.id !== exclude.galleryImageId && image.image_url === url)) return true;

  const settingsImages = [
    settings.logo_url,
    settings.hero_image_url,
    settings.about_image_url,
    ...settings.featured_activities.map((activity) => activity.image_url),
  ];
  if (settingsImages.includes(url)) return true;

  return false;
}
