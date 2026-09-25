import path from "node:path";
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
import {
  seedEvents,
  seedGalleryImages,
  seedPartyPackages,
  seedPlayPricing,
  seedReviews,
  seedSettings,
  seedToyCategories,
  seedToys,
} from "../src/lib/repo/seed-data";

export const projectRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
export const dataDir = path.join(projectRoot, "data");

const files: Record<string, unknown> = {
  "settings.json": seedSettings,
  "toy-categories.json": seedToyCategories,
  "toys.json": seedToys,
  "play-pricing.json": seedPlayPricing,
  "party-packages.json": seedPartyPackages,
  "events.json": seedEvents,
  "gallery.json": seedGalleryImages,
  "reviews.json": seedReviews,
};

/** Overwrites data/*.json with the clean, real seed content — no demo data. */
export async function writeCleanSeed(): Promise<void> {
  await fs.mkdir(dataDir, { recursive: true });
  for (const [name, data] of Object.entries(files)) {
    const filePath = path.join(dataDir, name);
    await fs.writeFile(filePath, `${JSON.stringify(data, null, 2)}\n`, "utf-8");
    console.log(`wrote ${path.relative(projectRoot, filePath)}`);
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  writeCleanSeed().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
