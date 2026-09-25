import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { IMAGE_VARIANT_WIDTHS, isUploadFolder, type ImageVariantWidth, type Storage, type UploadInput, type UploadResult } from "./types";

const moduleDir = path.dirname(fileURLToPath(import.meta.url));
// src/lib/storage -> project root
export const DEFAULT_UPLOADS_DIR = path.join(moduleDir, "..", "..", "..", "uploads");

/** Overridable via UPLOADS_DIR so tests (and the manual verification pass) never touch the real uploads/ folder. */
export function getUploadsDir(): string {
  return import.meta.env.UPLOADS_DIR || DEFAULT_UPLOADS_DIR;
}

const MANAGED_FILENAME = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/i;

/**
 * Resolves a value that might be either a full "/uploads/<folder>/<file>"
 * URL or a bare "<folder>/<file>" storage path into the storage-relative
 * "<folder>/<file>" form — but ONLY when it's structurally exactly what
 * this storage implementation would have produced (known folder, a
 * uuid.webp filename, no traversal). Anything else — external URLs,
 * static assets like /brand/logo.jpg, hand-crafted paths — returns null.
 */
function toManagedRelativePath(pathOrUrl: string): string | null {
  let rel = pathOrUrl.trim();
  if (rel.startsWith("/uploads/")) {
    rel = rel.slice("/uploads/".length);
  } else if (/^https?:\/\//i.test(rel) || rel.startsWith("/")) {
    // An external URL, or a root-relative static asset outside /uploads/ (e.g. /brand/logo.jpg).
    return null;
  }

  const parts = rel.split("/");
  if (parts.length !== 2) {
    return null;
  }
  const [folder, filename] = parts;
  if (!isUploadFolder(folder) || !MANAGED_FILENAME.test(filename)) {
    return null;
  }
  return `${folder}/${filename}`;
}

function isNotFound(error: unknown): error is NodeJS.ErrnoException {
  return typeof error === "object" && error !== null && (error as NodeJS.ErrnoException).code === "ENOENT";
}

function variantFilename(baseFilename: string, width: ImageVariantWidth): string {
  return baseFilename.replace(/\.webp$/i, `-${width}.webp`);
}

async function upload({ data, folder, variants }: UploadInput): Promise<UploadResult> {
  if (!isUploadFolder(folder)) {
    throw new Error(`Invalid upload folder: ${folder}`);
  }
  const dir = path.join(getUploadsDir(), folder);
  await fs.mkdir(dir, { recursive: true });

  const filename = `${randomUUID()}.webp`;
  await fs.writeFile(path.join(dir, filename), data);

  if (variants) {
    for (const width of IMAGE_VARIANT_WIDTHS) {
      const variantData = variants[width];
      if (variantData) {
        await fs.writeFile(path.join(dir, variantFilename(filename, width)), variantData);
      }
    }
  }

  const relPath = `${folder}/${filename}`;
  return { url: `/uploads/${relPath}`, path: relPath };
}

async function unlinkIfExists(filePath: string): Promise<void> {
  try {
    await fs.unlink(filePath);
  } catch (error) {
    if (!isNotFound(error)) {
      throw error;
    }
  }
}

async function remove(pathOrUrl: string): Promise<void> {
  const relPath = toManagedRelativePath(pathOrUrl);
  if (!relPath) {
    // Not ours to delete — a no-op, never touch anything we didn't create.
    return;
  }
  const dir = path.dirname(path.join(getUploadsDir(), relPath));
  const filename = path.basename(relPath);
  await unlinkIfExists(path.join(dir, filename));
  for (const width of IMAGE_VARIANT_WIDTHS) {
    await unlinkIfExists(path.join(dir, variantFilename(filename, width)));
  }
}

function isManaged(pathOrUrl: string): boolean {
  return toManagedRelativePath(pathOrUrl) !== null;
}

function variantUrl(url: string, width: ImageVariantWidth): string {
  const relPath = toManagedRelativePath(url);
  if (!relPath) {
    // Not one of ours (external URL, seed/static asset like /brand/logo.jpg) — nothing to vary.
    return url;
  }
  const dir = path.posix.dirname(relPath);
  const filename = path.posix.basename(relPath);
  return `/uploads/${dir}/${variantFilename(filename, width)}`;
}

export const localFileStorage: Storage = { upload, remove, isManaged, variantUrl };
