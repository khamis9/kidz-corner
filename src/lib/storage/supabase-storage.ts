import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  IMAGE_VARIANT_WIDTHS,
  UPLOAD_FOLDERS,
  isUploadFolder,
  type ImageVariantWidth,
  type Storage,
  type UploadInput,
  type UploadResult,
} from "./types";

const MANAGED_FILENAME = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/i;

function requireEnv(name: string): string {
  const value = (import.meta.env as Record<string, string | undefined>)[name];
  if (!value) {
    throw new Error(
      `${name} is not set. Add it to .env (see .env.example) before using STORAGE_DRIVER=supabase.`,
    );
  }
  return value;
}

function variantFilename(baseFilename: string, width: ImageVariantWidth): string {
  return baseFilename.replace(/\.webp$/i, `-${width}.webp`);
}

/**
 * Supabase Storage implementation of the Storage interface — one bucket
 * per upload folder (logo, toys, gallery, events, hero, about, packages,
 * misc), matching the local implementation's folder names exactly. Each
 * bucket is public-read (no auth token needed for a GET) with writes
 * restricted to the service role key only — see scripts/setup-supabase-buckets.ts,
 * which creates them with that policy.
 *
 * Env vars are read lazily in the constructor, not at module load, so
 * importing this file never requires STORAGE_DRIVER=supabase's env vars
 * to be set — only actually instantiating SupabaseStorage does.
 */
export class SupabaseStorage implements Storage {
  private readonly client: SupabaseClient;
  private readonly publicPrefix: string;

  constructor() {
    const url = requireEnv("SUPABASE_URL");
    // Storage writes (upload/remove) need the service role key — the same
    // reasoning as supabase-store.ts's read/write split applies here, but
    // storage has no equivalent "public read" client call to make: public
    // read access is a bucket policy enforced by Supabase's CDN itself,
    // not something this code calls through a client at all (getPublicUrl
    // just formats a URL string, it never hits the network).
    this.client = createClient(url, requireEnv("SUPABASE_SERVICE_ROLE_KEY"));
    this.publicPrefix = `${url.replace(/\/+$/, "")}/storage/v1/object/public/`;
  }

  /**
   * Resolves a value that might be a full Supabase Storage public URL or a
   * bare "<bucket>/<file>" path into the "<bucket>/<file>" form — but only
   * when it's structurally exactly what this storage would have produced
   * (a known bucket, a uuid.webp filename). Anything else (an external
   * URL, a seed/static asset like /brand/logo.jpg, a local-storage
   * "/uploads/..." URL left over from before switching drivers) returns
   * null, exactly like local-storage.ts's own toManagedRelativePath.
   */
  private toManagedPath(pathOrUrl: string): string | null {
    let rel = pathOrUrl.trim();
    if (rel.startsWith(this.publicPrefix)) {
      rel = rel.slice(this.publicPrefix.length);
    } else if (/^https?:\/\//i.test(rel) || rel.startsWith("/")) {
      return null;
    }

    const parts = rel.split("/");
    if (parts.length !== 2) return null;
    const [bucket, filename] = parts;
    if (!isUploadFolder(bucket) || !MANAGED_FILENAME.test(filename)) return null;
    return `${bucket}/${filename}`;
  }

  private publicUrl(bucket: string, filename: string): string {
    // getPublicUrl() is a pure local string format, never a network call.
    return this.client.storage.from(bucket).getPublicUrl(filename).data.publicUrl;
  }

  async upload({ data, folder, variants }: UploadInput): Promise<UploadResult> {
    if (!isUploadFolder(folder)) {
      throw new Error(`Invalid upload folder: ${folder}`);
    }
    const filename = `${randomUUID()}.webp`;

    const { error } = await this.client.storage
      .from(folder)
      .upload(filename, data, { contentType: "image/webp", upsert: false });
    if (error) {
      throw new Error(`Supabase Storage upload failed (${folder}/${filename}): ${error.message}`);
    }

    if (variants) {
      for (const width of IMAGE_VARIANT_WIDTHS) {
        const variantData = variants[width];
        if (variantData) {
          const variantName = variantFilename(filename, width);
          const { error: variantError } = await this.client.storage
            .from(folder)
            .upload(variantName, variantData, { contentType: "image/webp", upsert: false });
          if (variantError) {
            throw new Error(`Supabase Storage upload failed (${folder}/${variantName}): ${variantError.message}`);
          }
        }
      }
    }

    const relPath = `${folder}/${filename}`;
    return { url: this.publicUrl(folder, filename), path: relPath };
  }

  async remove(pathOrUrl: string): Promise<void> {
    const relPath = this.toManagedPath(pathOrUrl);
    if (!relPath) {
      // Not ours to delete — a no-op, never touch anything we didn't create.
      return;
    }
    const [bucket, filename] = relPath.split("/");
    const names = [filename, ...IMAGE_VARIANT_WIDTHS.map((w) => variantFilename(filename, w))];
    // Supabase Storage's remove() doesn't error on names that don't exist,
    // so this is safe even for a folder (like logo) that never got variants.
    const { error } = await this.client.storage.from(bucket).remove(names);
    if (error) {
      throw new Error(`Supabase Storage remove failed (${bucket}): ${error.message}`);
    }
  }

  isManaged(pathOrUrl: string): boolean {
    return this.toManagedPath(pathOrUrl) !== null;
  }

  variantUrl(url: string, width: ImageVariantWidth): string {
    const relPath = this.toManagedPath(url);
    if (!relPath) {
      // Not one of ours (external URL, seed/static asset, or a leftover
      // local-storage "/uploads/..." URL) — nothing to vary.
      return url;
    }
    const [bucket, filename] = relPath.split("/");
    return this.publicUrl(bucket, variantFilename(filename, width));
  }
}

// Re-exported so callers that only need the bucket list (e.g. a setup
// script) don't have to import from ./types directly.
export { UPLOAD_FOLDERS };
