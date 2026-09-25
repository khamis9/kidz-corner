import { localFileStorage } from "./local-storage";
import { SupabaseStorage } from "./supabase-storage";
import type { Storage } from "./types";

export type { Storage, UploadFolder, UploadInput, UploadResult, ImageVariantWidth } from "./types";
export { UPLOAD_FOLDERS, isUploadFolder, IMAGE_VARIANT_WIDTHS } from "./types";

/**
 * Which backend `storage` is. Defaults to "local" so nothing changes
 * until this is deliberately flipped — see supabase-storage.ts for what
 * it needs (Supabase env vars, buckets already created) before ever
 * setting this to "supabase".
 * Roll back at any time by unsetting STORAGE_DRIVER (or setting it back
 * to "local"); the local implementation is kept fully intact, not
 * replaced. This is a build-time env var (inlined by Vite for the SSR
 * bundle), so switching it requires a rebuild, not just a server restart.
 */
function createStorage(): Storage {
  const driver = import.meta.env.STORAGE_DRIVER || "local";
  if (driver === "supabase") {
    return new SupabaseStorage();
  }
  return localFileStorage;
}

export const storage: Storage = createStorage();
