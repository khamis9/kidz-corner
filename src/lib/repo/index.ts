import type {
  Event,
  GalleryImage,
  PartyPackage,
  PlayPricing,
  Review,
  SiteSettings,
  Toy,
  ToyCategory,
} from "../schema";
import { JsonStoreRepo } from "./json-store";
import { SupabaseStoreRepo } from "./supabase-store";

export type NewToyCategory = Omit<ToyCategory, "id">;
export type NewToy = Omit<Toy, "id">;
export type NewPlayPricing = Omit<PlayPricing, "id">;
export type NewPartyPackage = Omit<PartyPackage, "id">;
export type NewEvent = Omit<Event, "id">;
export type NewGalleryImage = Omit<GalleryImage, "id">;
export type NewReview = Omit<Review, "id">;

/**
 * The only interface pages and /admin are allowed to talk to.
 * Today it's backed by local JSON files (json-store.ts); a Supabase
 * implementation will be swapped in later behind this same interface.
 */
export interface Repo {
  getSettings(): Promise<SiteSettings>;
  updateSettings(data: Partial<SiteSettings>): Promise<SiteSettings>;

  listToyCategories(): Promise<ToyCategory[]>;
  getToyCategory(id: string): Promise<ToyCategory | null>;
  createToyCategory(data: NewToyCategory): Promise<ToyCategory>;
  updateToyCategory(id: string, data: Partial<NewToyCategory>): Promise<ToyCategory>;
  deleteToyCategory(id: string): Promise<void>;
  reorderToyCategories(orderedIds: string[]): Promise<void>;

  listToys(): Promise<Toy[]>;
  getToy(id: string): Promise<Toy | null>;
  createToy(data: NewToy): Promise<Toy>;
  updateToy(id: string, data: Partial<NewToy>): Promise<Toy>;
  deleteToy(id: string): Promise<void>;
  reorderToys(orderedIds: string[]): Promise<void>;

  listPlayPricing(): Promise<PlayPricing[]>;
  getPlayPricing(id: string): Promise<PlayPricing | null>;
  createPlayPricing(data: NewPlayPricing): Promise<PlayPricing>;
  updatePlayPricing(id: string, data: Partial<NewPlayPricing>): Promise<PlayPricing>;
  deletePlayPricing(id: string): Promise<void>;
  reorderPlayPricing(orderedIds: string[]): Promise<void>;

  listPartyPackages(): Promise<PartyPackage[]>;
  getPartyPackage(id: string): Promise<PartyPackage | null>;
  createPartyPackage(data: NewPartyPackage): Promise<PartyPackage>;
  updatePartyPackage(id: string, data: Partial<NewPartyPackage>): Promise<PartyPackage>;
  deletePartyPackage(id: string): Promise<void>;
  reorderPartyPackages(orderedIds: string[]): Promise<void>;

  listEvents(): Promise<Event[]>;
  getEvent(id: string): Promise<Event | null>;
  createEvent(data: NewEvent): Promise<Event>;
  updateEvent(id: string, data: Partial<NewEvent>): Promise<Event>;
  deleteEvent(id: string): Promise<void>;

  listGalleryImages(): Promise<GalleryImage[]>;
  getGalleryImage(id: string): Promise<GalleryImage | null>;
  createGalleryImage(data: NewGalleryImage): Promise<GalleryImage>;
  updateGalleryImage(id: string, data: Partial<NewGalleryImage>): Promise<GalleryImage>;
  deleteGalleryImage(id: string): Promise<void>;
  reorderGalleryImages(orderedIds: string[]): Promise<void>;

  listReviews(): Promise<Review[]>;
  getReview(id: string): Promise<Review | null>;
  createReview(data: NewReview): Promise<Review>;
  updateReview(id: string, data: Partial<NewReview>): Promise<Review>;
  deleteReview(id: string): Promise<void>;
}

/**
 * Which backend `repo` is. Defaults to "json" so nothing changes until
 * this is deliberately flipped — see scripts/migrate-to-supabase.ts and
 * supabase/migrations/001_init.sql before ever setting this to "supabase".
 * Roll back at any time by unsetting REPO_DRIVER (or setting it back to
 * "json"); the JSON implementation is kept fully intact, not replaced.
 */
function createRepo(): Repo {
  const driver = import.meta.env.REPO_DRIVER || "json";
  if (driver === "supabase") {
    return new SupabaseStoreRepo();
  }
  // Overridable via DATA_DIR so tests (and the manual verification pass) never touch the real data/ folder.
  return new JsonStoreRepo(import.meta.env.DATA_DIR || undefined);
}

export const repo: Repo = createRepo();
