import type { APIRoute } from "astro";
import { z } from "zod";
import { UPLOAD_FOLDERS } from "../../../lib/storage";
import { processAndStoreImage } from "../../../lib/admin/process-upload";
import { MAX_UPLOAD_BYTES } from "../../../lib/admin/image-validation";

const folderSchema = z.enum(UPLOAD_FOLDERS);

function errorResponse(status: number, message: string): Response {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export const POST: APIRoute = async ({ request, locals }) => {
  // The middleware already protects every /api/admin/* route, but every
  // mutating endpoint re-checks explicitly too — never trust that alone.
  if (!locals.session) {
    return errorResponse(401, "You need to be logged in.");
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return errorResponse(400, "Could not read the upload. Please try again.");
  }

  const folderResult = folderSchema.safeParse(formData.get("folder"));
  if (!folderResult.success) {
    return errorResponse(400, "That's not a valid photo section.");
  }
  const folder = folderResult.data;

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return errorResponse(400, "Please choose a photo to upload.");
  }
  // Fast-path reject on the declared size before reading the whole body in.
  if (file.size > MAX_UPLOAD_BYTES) {
    return errorResponse(400, "That photo is too large. Please choose one under 8MB.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const result = await processAndStoreImage(buffer, folder);

  if (!result.ok || !result.url) {
    return errorResponse(400, result.error ?? "Something went wrong. Please try again.");
  }

  return new Response(JSON.stringify({ url: result.url }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
};
