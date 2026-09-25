import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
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
import type {
  NewEvent,
  NewGalleryImage,
  NewPartyPackage,
  NewPlayPricing,
  NewReview,
  NewToy,
  NewToyCategory,
  Repo,
} from "./index";

/**
 * Two clients, not one, on purpose (see the migration summary's RLS
 * write-up for the reasoning): the anon key for every public-facing read,
 * the service role key — which bypasses Row Level Security entirely —
 * for every admin write. Neither client is ever exposed to the browser;
 * this module only ever runs server-side. Created lazily (not at module
 * load) so simply importing this file never requires the Supabase env
 * vars to be set — only actually instantiating SupabaseStoreRepo does.
 */
function requireEnv(name: string): string {
  const value = (import.meta.env as Record<string, string | undefined>)[name];
  if (!value) {
    throw new Error(
      `${name} is not set. Add it to .env (see .env.example) before using REPO_DRIVER=supabase.`,
    );
  }
  return value;
}

function assertOk<T>(result: { data: T | null; error: { message: string } | null }, context: string): T {
  if (result.error) {
    throw new Error(`Supabase error (${context}): ${result.error.message}`);
  }
  if (result.data === null) {
    throw new Error(`Supabase error (${context}): no data returned`);
  }
  return result.data;
}

interface Identifiable {
  id: string;
}

/** A thin, generic CRUD wrapper over one table, mirroring JsonCollection's shape in json-store.ts. */
class SupabaseTable<T extends Identifiable> {
  constructor(
    private readonly table: string,
    private readonly readClient: SupabaseClient,
    private readonly writeClient: SupabaseClient,
    /** Whether this table has a sort_order column to order by / reorder. Events and Reviews don't. */
    private readonly sortable: boolean = true,
  ) {}

  async list(): Promise<T[]> {
    let query = this.readClient.from(this.table).select("*");
    if (this.sortable) query = query.order("sort_order", { ascending: true });
    const result = await query;
    return assertOk(result, `${this.table}.list`) as T[];
  }

  async get(id: string): Promise<T | null> {
    const result = await this.readClient.from(this.table).select("*").eq("id", id).maybeSingle();
    if (result.error) {
      throw new Error(`Supabase error (${this.table}.get): ${result.error.message}`);
    }
    return (result.data as T | null) ?? null;
  }

  async create(data: Omit<T, "id">): Promise<T> {
    const row = { ...data, id: randomUUID() };
    // This client isn't generated against the DB schema (no `Database`
    // generic passed to createClient), so its query builder can't verify
    // row shapes at the type level — the runtime shape is guaranteed by
    // 001_init.sql matching src/lib/schema.ts field-for-field instead.
    const result = await this.writeClient.from(this.table).insert(row as never).select().single();
    return assertOk(result, `${this.table}.create`) as T;
  }

  async update(id: string, data: Partial<Omit<T, "id">>): Promise<T> {
    const result = await this.writeClient.from(this.table).update(data as never).eq("id", id).select().single();
    if (result.error || !result.data) {
      throw new Error(`Not found in ${this.table}: ${id}`);
    }
    return result.data as T;
  }

  async delete(id: string): Promise<void> {
    const result = await this.writeClient.from(this.table).delete().eq("id", id);
    if (result.error) {
      throw new Error(`Supabase error (${this.table}.delete): ${result.error.message}`);
    }
  }

  /**
   * Sets sort_order to match `orderedIds`'s position, one UPDATE per row
   * (a partial upsert can't be used here without first re-fetching every
   * other column, since upsert treats omitted columns as their default,
   * not "leave unchanged"). Matches JsonCollection.reorder's own
   * all-or-nothing semantics closely enough for this admin-only, low-row-count use.
   */
  async reorder(orderedIds: string[]): Promise<void> {
    if (!this.sortable) {
      throw new Error(`${this.table} has no sort_order column to reorder`);
    }
    const results = await Promise.all(
      orderedIds.map((id, index) =>
        this.writeClient.from(this.table).update({ sort_order: index }).eq("id", id),
      ),
    );
    const failed = results.find((r) => r.error);
    if (failed?.error) {
      throw new Error(`Supabase error (${this.table}.reorder): ${failed.error.message}`);
    }
  }
}

export class SupabaseStoreRepo implements Repo {
  private readonly readClient: SupabaseClient;
  private readonly writeClient: SupabaseClient;

  private readonly toyCategories: SupabaseTable<ToyCategory>;
  private readonly toys: SupabaseTable<Toy>;
  private readonly playPricing: SupabaseTable<PlayPricing>;
  private readonly partyPackages: SupabaseTable<PartyPackage>;
  private readonly events: SupabaseTable<Event>;
  private readonly galleryImages: SupabaseTable<GalleryImage>;
  private readonly reviews: SupabaseTable<Review>;

  constructor() {
    const url = requireEnv("SUPABASE_URL");
    // Public-facing reads use the anon key (RLS grants SELECT to everyone
    // regardless), so this server never needs the service role key just to
    // render a page — only to write. See the migration summary for why.
    this.readClient = createClient(url, requireEnv("SUPABASE_ANON_KEY"));
    this.writeClient = createClient(url, requireEnv("SUPABASE_SERVICE_ROLE_KEY"));

    this.toyCategories = new SupabaseTable("toy_categories", this.readClient, this.writeClient);
    this.toys = new SupabaseTable("toys", this.readClient, this.writeClient);
    this.playPricing = new SupabaseTable("play_pricing", this.readClient, this.writeClient);
    this.partyPackages = new SupabaseTable("party_packages", this.readClient, this.writeClient);
    this.events = new SupabaseTable("events", this.readClient, this.writeClient, false);
    this.galleryImages = new SupabaseTable("gallery_images", this.readClient, this.writeClient);
    this.reviews = new SupabaseTable("reviews", this.readClient, this.writeClient, false);
  }

  async getSettings(): Promise<SiteSettings> {
    const result = await this.readClient.from("settings").select("*").eq("id", 1).maybeSingle();
    const row = assertOk(result, "settings.get");
    // Drop the DB-only "id" column (always 1) — SiteSettings has no id field.
    const { id: _id, ...settings } = row as SiteSettings & { id: number };
    return settings as SiteSettings;
  }

  async updateSettings(data: Partial<SiteSettings>): Promise<SiteSettings> {
    const result = await this.writeClient.from("settings").update(data).eq("id", 1).select().single();
    const row = assertOk(result, "settings.update");
    const { id: _id, ...settings } = row as SiteSettings & { id: number };
    return settings as SiteSettings;
  }

  listToyCategories(): Promise<ToyCategory[]> {
    return this.toyCategories.list();
  }
  getToyCategory(id: string): Promise<ToyCategory | null> {
    return this.toyCategories.get(id);
  }
  createToyCategory(data: NewToyCategory): Promise<ToyCategory> {
    return this.toyCategories.create(data);
  }
  updateToyCategory(id: string, data: Partial<NewToyCategory>): Promise<ToyCategory> {
    return this.toyCategories.update(id, data);
  }
  deleteToyCategory(id: string): Promise<void> {
    return this.toyCategories.delete(id);
  }
  reorderToyCategories(orderedIds: string[]): Promise<void> {
    return this.toyCategories.reorder(orderedIds);
  }

  listToys(): Promise<Toy[]> {
    return this.toys.list();
  }
  getToy(id: string): Promise<Toy | null> {
    return this.toys.get(id);
  }
  createToy(data: NewToy): Promise<Toy> {
    return this.toys.create(data);
  }
  updateToy(id: string, data: Partial<NewToy>): Promise<Toy> {
    return this.toys.update(id, data);
  }
  deleteToy(id: string): Promise<void> {
    return this.toys.delete(id);
  }
  reorderToys(orderedIds: string[]): Promise<void> {
    return this.toys.reorder(orderedIds);
  }

  listPlayPricing(): Promise<PlayPricing[]> {
    return this.playPricing.list();
  }
  getPlayPricing(id: string): Promise<PlayPricing | null> {
    return this.playPricing.get(id);
  }
  createPlayPricing(data: NewPlayPricing): Promise<PlayPricing> {
    return this.playPricing.create(data);
  }
  updatePlayPricing(id: string, data: Partial<NewPlayPricing>): Promise<PlayPricing> {
    return this.playPricing.update(id, data);
  }
  deletePlayPricing(id: string): Promise<void> {
    return this.playPricing.delete(id);
  }
  reorderPlayPricing(orderedIds: string[]): Promise<void> {
    return this.playPricing.reorder(orderedIds);
  }

  listPartyPackages(): Promise<PartyPackage[]> {
    return this.partyPackages.list();
  }
  getPartyPackage(id: string): Promise<PartyPackage | null> {
    return this.partyPackages.get(id);
  }
  createPartyPackage(data: NewPartyPackage): Promise<PartyPackage> {
    return this.partyPackages.create(data);
  }
  updatePartyPackage(id: string, data: Partial<NewPartyPackage>): Promise<PartyPackage> {
    return this.partyPackages.update(id, data);
  }
  deletePartyPackage(id: string): Promise<void> {
    return this.partyPackages.delete(id);
  }
  reorderPartyPackages(orderedIds: string[]): Promise<void> {
    return this.partyPackages.reorder(orderedIds);
  }

  listEvents(): Promise<Event[]> {
    return this.events.list();
  }
  getEvent(id: string): Promise<Event | null> {
    return this.events.get(id);
  }
  createEvent(data: NewEvent): Promise<Event> {
    return this.events.create(data);
  }
  updateEvent(id: string, data: Partial<NewEvent>): Promise<Event> {
    return this.events.update(id, data);
  }
  deleteEvent(id: string): Promise<void> {
    return this.events.delete(id);
  }

  listGalleryImages(): Promise<GalleryImage[]> {
    return this.galleryImages.list();
  }
  getGalleryImage(id: string): Promise<GalleryImage | null> {
    return this.galleryImages.get(id);
  }
  createGalleryImage(data: NewGalleryImage): Promise<GalleryImage> {
    return this.galleryImages.create(data);
  }
  updateGalleryImage(id: string, data: Partial<NewGalleryImage>): Promise<GalleryImage> {
    return this.galleryImages.update(id, data);
  }
  deleteGalleryImage(id: string): Promise<void> {
    return this.galleryImages.delete(id);
  }
  reorderGalleryImages(orderedIds: string[]): Promise<void> {
    return this.galleryImages.reorder(orderedIds);
  }

  listReviews(): Promise<Review[]> {
    return this.reviews.list();
  }
  getReview(id: string): Promise<Review | null> {
    return this.reviews.get(id);
  }
  createReview(data: NewReview): Promise<Review> {
    return this.reviews.create(data);
  }
  updateReview(id: string, data: Partial<NewReview>): Promise<Review> {
    return this.reviews.update(id, data);
  }
  deleteReview(id: string): Promise<void> {
    return this.reviews.delete(id);
  }
}
