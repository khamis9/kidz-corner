// One-time migration: copies every data/*.json file into the matching
// Supabase table, preserving ids and sort_order exactly. Safe to run more
// than once — every table is upserted on its "id" column, never inserted
// blindly, so re-running this after a partial failure (or just to pick up
// a manual data/*.json edit) never duplicates rows.
//
// Prerequisites:
//   1. Run the SQL in supabase/migrations/001_init.sql against your
//      Supabase project first (see that file's own header for how).
//   2. Make sure SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set in
//      .env (the service role key is required — it's the only key this
//      script uses, since RLS blocks anon/authenticated writes entirely).
//
// Run with: npm run migrate:supabase
//
// This script only READS data/*.json and only WRITES to Supabase. It
// never modifies data/*.json, and it does not touch REPO_DRIVER — the
// site keeps reading from the JSON files until you deliberately flip
// REPO_DRIVER=supabase in .env.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const projectRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = path.join(projectRoot, "data");
const envPath = path.join(projectRoot, ".env");

function readEnvVar(name: string): string {
  let raw: string;
  try {
    raw = fs.readFileSync(envPath, "utf-8");
  } catch {
    throw new Error(`Could not read ${envPath}. Copy .env.example to .env and fill it in first.`);
  }
  const match = raw.match(new RegExp(`^${name}=(.*)$`, "m"));
  const value = match?.[1]?.trim();
  if (!value) {
    throw new Error(`${name} is not set in .env. Add it before running this script.`);
  }
  return value;
}

function readJsonFile<T>(filename: string): T {
  const filePath = path.join(dataDir, filename);
  return JSON.parse(fs.readFileSync(filePath, "utf-8")) as T;
}

async function main() {
  const supabaseUrl = readEnvVar("SUPABASE_URL");
  const serviceRoleKey = readEnvVar("SUPABASE_SERVICE_ROLE_KEY");
  // The service role key is required here on purpose: it's the only key
  // that can write under the RLS policies in 001_init.sql (anon/authenticated
  // get no write policy at all), and this script never touches the browser.
  const supabase = createClient(supabaseUrl, serviceRoleKey);

  async function upsertTable(table: string, rows: Record<string, unknown>[]): Promise<void> {
    if (rows.length === 0) {
      console.log(`  ${table}: nothing to migrate (data/*.json has no rows).`);
      return;
    }
    const { error } = await supabase.from(table).upsert(rows, { onConflict: "id" });
    if (error) {
      throw new Error(`Failed to upsert into "${table}": ${error.message}`);
    }
    console.log(`  ${table}: upserted ${rows.length} row(s).`);
  }

  console.log("Migrating data/*.json into Supabase (upsert — safe to run more than once).\n");

  // settings.json is a single flat object, not an array, and has no "id"
  // field of its own — the table's single row is always id=1.
  const settings = readJsonFile<Record<string, unknown>>("settings.json");
  await upsertTable("settings", [{ id: 1, ...settings }]);

  // toy_categories and toys must migrate in this order: toys.category_id
  // is a foreign key into toy_categories.
  await upsertTable("toy_categories", readJsonFile("toy-categories.json"));
  await upsertTable("toys", readJsonFile("toys.json"));

  await upsertTable("play_pricing", readJsonFile("play-pricing.json"));
  await upsertTable("party_packages", readJsonFile("party-packages.json"));
  await upsertTable("events", readJsonFile("events.json"));
  await upsertTable("gallery_images", readJsonFile("gallery.json"));
  await upsertTable("reviews", readJsonFile("reviews.json"));

  console.log("\nDone. data/*.json was not modified.");
}

main().catch((error) => {
  console.error("\nMigration failed:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
