import { mkdtemp, rm, readFile } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { JsonStoreRepo } from "./json-store";
import { seedSettings, seedToyCategories } from "./seed-data";

let tempDir: string;
let repo: JsonStoreRepo;

beforeEach(async () => {
  tempDir = await mkdtemp(path.join(os.tmpdir(), "kidz-corner-repo-"));
  repo = new JsonStoreRepo(tempDir);
});

afterEach(async () => {
  await rm(tempDir, { recursive: true, force: true });
});

describe("settings", () => {
  it("returns and persists seed settings on first read", async () => {
    const settings = await repo.getSettings();
    expect(settings).toEqual(seedSettings);

    const raw = await readFile(path.join(tempDir, "settings.json"), "utf-8");
    expect(JSON.parse(raw)).toEqual(seedSettings);
  });

  it("merges partial updates and persists them", async () => {
    const updated = await repo.updateSettings({ tagline: "New tagline" });
    expect(updated.tagline).toBe("New tagline");
    expect(updated.business_name).toBe(seedSettings.business_name);

    const reloaded = await repo.getSettings();
    expect(reloaded.tagline).toBe("New tagline");
  });
});

describe("toy categories (list/get/create/update/delete/reorder)", () => {
  it("lists seed data sorted by sort_order", async () => {
    const categories = await repo.listToyCategories();
    expect(categories).toEqual(seedToyCategories);
  });

  it("creates a new category with a generated id", async () => {
    const created = await repo.createToyCategory({ name: "Puzzles", slug: "puzzles", sort_order: 99 });
    expect(created.id).toBeTruthy();
    expect(created.name).toBe("Puzzles");

    const fetched = await repo.getToyCategory(created.id);
    expect(fetched).toEqual(created);
  });

  it("updates an existing category", async () => {
    const [first] = await repo.listToyCategories();
    const updated = await repo.updateToyCategory(first.id, { name: "Renamed" });
    expect(updated.name).toBe("Renamed");
    expect(updated.id).toBe(first.id);
  });

  it("throws when updating a category that does not exist", async () => {
    await expect(repo.updateToyCategory("missing-id", { name: "x" })).rejects.toThrow();
  });

  it("deletes a category", async () => {
    const [first] = await repo.listToyCategories();
    await repo.deleteToyCategory(first.id);
    const remaining = await repo.listToyCategories();
    expect(remaining.find((c) => c.id === first.id)).toBeUndefined();
  });

  it("reorders categories", async () => {
    const categories = await repo.listToyCategories();
    const reversedIds = categories.map((c) => c.id).reverse();
    await repo.reorderToyCategories(reversedIds);
    const reordered = await repo.listToyCategories();
    expect(reordered.map((c) => c.id)).toEqual(reversedIds);
  });

  it("returns null for a missing category", async () => {
    expect(await repo.getToyCategory("does-not-exist")).toBeNull();
  });
});

describe("toys", () => {
  it("creates, updates and deletes a toy", async () => {
    const categories = await repo.listToyCategories();
    const created = await repo.createToy({
      name: "Test Toy",
      slug: "test-toy",
      category_id: categories[0].id,
      image_url: null,
      toy_images: [],
      price: 4000,
      age_range: "3-6",
      description: "A toy created in a test.",
      in_stock: true,
      featured: false,
      is_sample: false,
      sort_order: 0,
    });

    const updated = await repo.updateToy(created.id, { price: 4500, in_stock: false });
    expect(updated.price).toBe(4500);
    expect(updated.in_stock).toBe(false);

    await repo.deleteToy(created.id);
    expect(await repo.getToy(created.id)).toBeNull();
  });
});

describe("events (no reorder)", () => {
  it("creates, updates and deletes an event", async () => {
    const created = await repo.createEvent({
      title: "Test Event",
      event_date: "2026-12-01",
      start_time: "10:00",
      description: "A test event.",
      price: 5000,
      image_url: null,
      is_published: false,
    });

    const updated = await repo.updateEvent(created.id, { is_published: true });
    expect(updated.is_published).toBe(true);

    await repo.deleteEvent(created.id);
    expect(await repo.getEvent(created.id)).toBeNull();
  });

  it("supports price: null meaning free or 'ask us'", async () => {
    const created = await repo.createEvent({
      title: "Free Community Day",
      event_date: "2026-12-15",
      start_time: "11:00",
      description: "A free test event.",
      price: null,
      image_url: null,
      is_published: true,
    });
    expect(created.price).toBeNull();
  });
});

describe("party packages", () => {
  it("supports price: null meaning available on request", async () => {
    const created = await repo.createPartyPackage({
      name: "Test Package",
      price: null,
      max_children: 10,
      inclusions: ["cake"],
      themes: ["superhero"],
      decorations: ["balloons"],
      food_options: ["pizza"],
      entertainment: ["clown"],
      addons: [],
      sort_order: 0,
    });
    expect(created.price).toBeNull();
  });
});
