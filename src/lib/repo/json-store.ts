import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs/promises";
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
import type { Repo, NewEvent, NewGalleryImage, NewPartyPackage, NewPlayPricing, NewReview, NewToy, NewToyCategory } from "./index";
import {
  seedEvents,
  seedGalleryImages,
  seedPartyPackages,
  seedPlayPricing,
  seedReviews,
  seedSettings,
  seedToyCategories,
  seedToys,
} from "./seed-data";

const moduleDir = path.dirname(fileURLToPath(import.meta.url));
// src/lib/repo -> project root
export const DEFAULT_DATA_DIR = path.join(moduleDir, "..", "..", "..", "data");

function isNotFound(error: unknown): error is NodeJS.ErrnoException {
  return typeof error === "object" && error !== null && (error as NodeJS.ErrnoException).code === "ENOENT";
}

async function readJson<T>(filePath: string, seed: T): Promise<T> {
  try {
    const raw = await fs.readFile(filePath, "utf-8");
    return JSON.parse(raw) as T;
  } catch (error) {
    if (isNotFound(error)) {
      await writeJson(filePath, seed);
      return seed;
    }
    throw error;
  }
}

async function writeJson<T>(filePath: string, data: T): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tmpPath = path.join(
    path.dirname(filePath),
    `.${path.basename(filePath)}.${process.pid}.${Date.now()}.tmp`,
  );
  await fs.writeFile(tmpPath, `${JSON.stringify(data, null, 2)}\n`, "utf-8");
  await fs.rename(tmpPath, filePath);
}

interface Identifiable {
  id: string;
  sort_order?: number;
}

class JsonCollection<T extends Identifiable> {
  constructor(
    private readonly filePath: string,
    private readonly seed: T[],
  ) {}

  async list(): Promise<T[]> {
    const items = await readJson(this.filePath, this.seed);
    return [...items].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  }

  async get(id: string): Promise<T | null> {
    const items = await readJson(this.filePath, this.seed);
    return items.find((item) => item.id === id) ?? null;
  }

  async create(data: Omit<T, "id">): Promise<T> {
    const items = await readJson(this.filePath, this.seed);
    const item = { ...data, id: randomUUID() } as T;
    items.push(item);
    await writeJson(this.filePath, items);
    return item;
  }

  async update(id: string, data: Partial<Omit<T, "id">>): Promise<T> {
    const items = await readJson(this.filePath, this.seed);
    const index = items.findIndex((item) => item.id === id);
    if (index === -1) {
      throw new Error(`Not found in ${path.basename(this.filePath)}: ${id}`);
    }
    const updated = { ...items[index], ...data, id } as T;
    items[index] = updated;
    await writeJson(this.filePath, items);
    return updated;
  }

  async delete(id: string): Promise<void> {
    const items = await readJson(this.filePath, this.seed);
    await writeJson(
      this.filePath,
      items.filter((item) => item.id !== id),
    );
  }

  async reorder(orderedIds: string[]): Promise<void> {
    const items = await readJson(this.filePath, this.seed);
    const byId = new Map(items.map((item) => [item.id, item]));
    orderedIds.forEach((id, index) => {
      const item = byId.get(id);
      if (item) {
        item.sort_order = index;
      }
    });
    await writeJson(this.filePath, items);
  }
}

export class JsonStoreRepo implements Repo {
  private readonly settingsPath: string;
  private readonly toyCategories: JsonCollection<ToyCategory>;
  private readonly toys: JsonCollection<Toy>;
  private readonly playPricing: JsonCollection<PlayPricing>;
  private readonly partyPackages: JsonCollection<PartyPackage>;
  private readonly events: JsonCollection<Event>;
  private readonly galleryImages: JsonCollection<GalleryImage>;
  private readonly reviews: JsonCollection<Review>;

  constructor(dataDir: string = DEFAULT_DATA_DIR) {
    const file = (name: string) => path.join(dataDir, name);
    this.settingsPath = file("settings.json");
    this.toyCategories = new JsonCollection<ToyCategory>(file("toy-categories.json"), seedToyCategories);
    this.toys = new JsonCollection<Toy>(file("toys.json"), seedToys);
    this.playPricing = new JsonCollection<PlayPricing>(file("play-pricing.json"), seedPlayPricing);
    this.partyPackages = new JsonCollection<PartyPackage>(file("party-packages.json"), seedPartyPackages);
    this.events = new JsonCollection<Event>(file("events.json"), seedEvents);
    this.galleryImages = new JsonCollection<GalleryImage>(file("gallery.json"), seedGalleryImages);
    this.reviews = new JsonCollection<Review>(file("reviews.json"), seedReviews);
  }

  async getSettings(): Promise<SiteSettings> {
    return readJson(this.settingsPath, seedSettings);
  }

  async updateSettings(data: Partial<SiteSettings>): Promise<SiteSettings> {
    const current = await this.getSettings();
    const updated = { ...current, ...data };
    await writeJson(this.settingsPath, updated);
    return updated;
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
