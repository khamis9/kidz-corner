import sharp from "sharp";
import { IMAGE_VARIANT_WIDTHS, storage, type ImageVariantWidth, type UploadFolder } from "../storage";
import { detectImageType, MAX_IMAGE_DIMENSION, MAX_UPLOAD_BYTES } from "./image-validation";

export interface ProcessUploadResult {
  ok: boolean;
  url?: string;
  error?: string;
}

/**
 * The shared image pipeline behind POST /api/admin/upload: verifies the
 * real file type by magic bytes, caps size/dimensions, auto-rotates from
 * EXIF then strips all metadata, resizes to fit, and re-encodes as WebP.
 * Used both by the single-file upload endpoint and by the gallery's
 * no-JS multi-file form, which processes raw uploaded files server-side
 * instead of going through a client-side XHR step.
 */
export async function processAndStoreImage(buffer: Buffer, folder: UploadFolder): Promise<ProcessUploadResult> {
  if (buffer.length === 0) {
    return { ok: false, error: "That file looks empty. Please choose a different photo." };
  }
  if (buffer.length > MAX_UPLOAD_BYTES) {
    return { ok: false, error: "That photo is too large. Please choose one under 8MB." };
  }
  if (!detectImageType(buffer)) {
    return { ok: false, error: "That doesn't look like a real JPEG, PNG or WebP photo." };
  }

  const image = sharp(buffer, { failOn: "none" }).rotate();

  let metadata: Awaited<ReturnType<typeof image.metadata>>;
  try {
    metadata = await image.metadata();
  } catch {
    return { ok: false, error: "We couldn't read that photo. Please try a different file." };
  }

  const longestSide = Math.max(metadata.width ?? 0, metadata.height ?? 0);
  if (longestSide > MAX_IMAGE_DIMENSION) {
    return { ok: false, error: `That photo's dimensions are too large (max ${MAX_IMAGE_DIMENSION}px on the longest side).` };
  }

  const maxDimension = folder === "logo" ? 800 : 1600;

  let outputBuffer: Buffer;
  let variants: Partial<Record<ImageVariantWidth, Buffer>> | undefined;
  try {
    outputBuffer = await image
      .clone()
      .resize({ width: maxDimension, height: maxDimension, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();

    // The logo has one fixed size (800px) everywhere it's used — no
    // responsive srcset needed. Every other folder gets smaller renditions
    // for slow mobile connections.
    if (folder !== "logo") {
      const entries = await Promise.all(
        IMAGE_VARIANT_WIDTHS.map(async (width) => {
          const buffer = await image
            .clone()
            .resize({ width, height: width, fit: "inside", withoutEnlargement: true })
            .webp({ quality: 82 })
            .toBuffer();
          return [width, buffer] as const;
        }),
      );
      variants = Object.fromEntries(entries);
    }
  } catch {
    return { ok: false, error: "Something went wrong processing that photo. Please try again." };
  }

  try {
    const { url } = await storage.upload({ data: outputBuffer, folder, variants });
    return { ok: true, url };
  } catch {
    return { ok: false, error: "Something went wrong saving that photo. Please try again." };
  }
}
