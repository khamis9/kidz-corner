// One-time setup: creates the 8 Supabase Storage buckets that
// src/lib/storage/supabase-storage.ts expects (one per UploadFolder), each
// public-read (so <img src> works with no auth) with writes left to the
// service role key only — there is no insert/update/delete policy for
// anon/authenticated on the storage.objects table, matching the same
// RLS pattern used for the Postgres tables in supabase/migrations/001_init.sql.
//
// Safe to run more than once: createBucket() on a bucket that already
// exists returns a "Bucket already exists" error, which this script treats
// as a no-op rather than a failure.
//
// Run with: npx tsx scripts/setup-supabase-buckets.ts
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { UPLOAD_FOLDERS } from "../src/lib/storage/types";

const projectRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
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

async function main() {
  const supabaseUrl = readEnvVar("SUPABASE_URL");
  const serviceRoleKey = readEnvVar("SUPABASE_SERVICE_ROLE_KEY");
  const supabase = createClient(supabaseUrl, serviceRoleKey);

  console.log("Creating Supabase Storage buckets (safe to run more than once).\n");

  for (const folder of UPLOAD_FOLDERS) {
    const { error } = await supabase.storage.createBucket(folder, {
      public: true,
      fileSizeLimit: "10MB",
      allowedMimeTypes: ["image/webp"],
    });
    if (error) {
      if (/already exists/i.test(error.message)) {
        console.log(`  ${folder}: already exists, skipping.`);
        continue;
      }
      throw new Error(`Failed to create bucket "${folder}": ${error.message}`);
    }
    console.log(`  ${folder}: created (public read, 10MB limit, image/webp only).`);
  }

  console.log("\nDone. Writes still require the service role key — no write policy");
  console.log("was granted to anon/authenticated, so this matches the DB tables' RLS.");
}

main().catch((error) => {
  console.error("\nBucket setup failed:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
