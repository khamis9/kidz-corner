/** Folders an upload can go into — also enforced by the upload endpoint's zod schema. */
export const UPLOAD_FOLDERS = [
  "logo",
  "toys",
  "gallery",
  "events",
  "hero",
  "about",
  "packages",
  "misc",
] as const;
export type UploadFolder = (typeof UPLOAD_FOLDERS)[number];

export function isUploadFolder(value: string): value is UploadFolder {
  return (UPLOAD_FOLDERS as readonly string[]).includes(value);
}

/** The smaller renditions generated alongside the main upload, for responsive <img srcset>. Never generated for the logo folder, which stays single-size. */
export const IMAGE_VARIANT_WIDTHS = [400, 800] as const;
export type ImageVariantWidth = (typeof IMAGE_VARIANT_WIDTHS)[number];

export interface UploadInput {
  data: Buffer;
  folder: UploadFolder;
  /** Smaller WebP renditions to store alongside `data`, keyed by width (e.g. `<uuid>-400.webp`, `<uuid>-800.webp`). Omit for folders that don't need responsive variants (logo). */
  variants?: Partial<Record<ImageVariantWidth, Buffer>>;
  /** Accepted for interface completeness, but never used to name the stored file: every upload is always saved as a fresh `<uuid>.webp`, regardless of what was originally uploaded. */
  originalName?: string;
}

export interface UploadResult {
  /** Public URL the site/admin can use directly, e.g. "/uploads/toys/<uuid>.webp". */
  url: string;
  /** Storage-relative identifier, e.g. "toys/<uuid>.webp" — stable even if the public URL prefix ever changes. */
  path: string;
}

/**
 * The only interface admin pages/endpoints are allowed to talk to for
 * uploaded images. Today it's backed by local disk (local-storage.ts); a
 * Supabase Storage implementation will be dropped in later behind this
 * same interface. Never import local-storage.ts directly outside this
 * directory.
 */
export interface Storage {
  upload(input: UploadInput): Promise<UploadResult>;
  /** No-ops safely if the path/URL doesn't belong to this storage (isManaged is false). Deletes any variants alongside the original. */
  remove(pathOrUrl: string): Promise<void>;
  /** True only for files this storage created — never true for seed/static assets like /brand/logo.jpg. */
  isManaged(pathOrUrl: string): boolean;
  /**
   * Pure (no I/O): the URL for a smaller rendition of a managed image at
   * `width`, or `url` unchanged when it isn't a managed image this storage
   * could have generated a variant for. Does not guarantee the variant
   * file actually exists on disk yet (e.g. an image uploaded before this
   * feature existed) — the file-serving route falls back to the original
   * in that case, so this never produces a URL a caller can't safely use.
   */
  variantUrl(url: string, width: ImageVariantWidth): string;
}
