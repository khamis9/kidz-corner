import type { APIRoute } from "astro";
import fs from "node:fs/promises";
import path from "node:path";
import { UPLOAD_FOLDERS } from "../../lib/storage";
import { getUploadsDir } from "../../lib/storage/local-storage";

const CONTENT_TYPES: Record<string, string> = {
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
};

const notFound = () => new Response("Not found", { status: 404 });

export const GET: APIRoute = async ({ params }) => {
  const rawPath = params.path;
  if (!rawPath) {
    return notFound();
  }

  const segments = rawPath.split("/").filter(Boolean);
  if (segments.length !== 2) {
    return notFound();
  }
  const [folder, filename] = segments;

  if (!(UPLOAD_FOLDERS as readonly string[]).includes(folder)) {
    return notFound();
  }
  if (filename.includes("..") || filename.includes("/") || filename.includes("\\")) {
    return notFound();
  }

  const ext = path.extname(filename).toLowerCase();
  const contentType = CONTENT_TYPES[ext];
  if (!contentType) {
    return notFound();
  }

  const uploadsDir = getUploadsDir();
  const folderDir = path.resolve(uploadsDir, folder);
  const filePath = path.resolve(folderDir, filename);

  // Defense in depth: even if the checks above were somehow bypassed, never
  // serve a file that resolved outside the expected folder.
  if (filePath !== path.join(folderDir, filename)) {
    return notFound();
  }

  const respondWith = (data: Buffer) =>
    new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": contentType,
        // Filenames are random UUIDs, never reused — safe to cache forever.
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });

  try {
    return respondWith(await fs.readFile(filePath));
  } catch {
    // A "<uuid>-400.webp"/"<uuid>-800.webp" variant that doesn't exist yet
    // (the image was uploaded before variants existed) falls back to the
    // original file, so variantUrl() never has to guess whether one exists.
    const variantMatch = filename.match(/^([0-9a-f-]{36})-(?:400|800)\.webp$/i);
    if (variantMatch) {
      try {
        return respondWith(await fs.readFile(path.join(folderDir, `${variantMatch[1]}.webp`)));
      } catch {
        return notFound();
      }
    }
    return notFound();
  }
};
