import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./upload";

let tempDir: string;

beforeEach(async () => {
  tempDir = await mkdtemp(path.join(os.tmpdir(), "kidz-corner-upload-test-"));
  vi.stubEnv("UPLOADS_DIR", tempDir);
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(tempDir, { recursive: true, force: true });
});

function makeRequest(fields: Record<string, string | Blob>): Request {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    form.append(key, value);
  }
  return new Request("http://localhost/api/admin/upload", { method: "POST", body: form });
}

const authedLocals = { session: { userId: "admin", expiresAt: Date.now() + 100000 } };

async function tinyPngBlob(): Promise<Blob> {
  const buffer = await sharp({
    create: { width: 4, height: 4, channels: 3, background: { r: 200, g: 100, b: 50 } },
  })
    .png()
    .toBuffer();
  return new Blob([buffer], { type: "image/png" });
}

describe("POST /api/admin/upload", () => {
  it("rejects an unauthenticated request even before looking at the body", async () => {
    const request = makeRequest({ folder: "toys", file: await tinyPngBlob() });
    // @ts-expect-error minimal APIContext stub for a direct handler call
    const response = await POST({ request, locals: { session: null } });
    expect(response.status).toBe(401);
  });

  it("rejects a missing file", async () => {
    const request = makeRequest({ folder: "toys" });
    // @ts-expect-error minimal APIContext stub
    const response = await POST({ request, locals: authedLocals });
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toMatch(/choose a photo/i);
  });

  it("rejects an invalid/traversal folder value", async () => {
    const request = makeRequest({ folder: "../../etc", file: await tinyPngBlob() });
    // @ts-expect-error minimal APIContext stub
    const response = await POST({ request, locals: authedLocals });
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toMatch(/not a valid photo section/i);
  });

  it("rejects a file over the 8MB limit", async () => {
    const oversized = new Blob([new Uint8Array(8 * 1024 * 1024 + 1)], { type: "image/png" });
    const request = makeRequest({ folder: "toys", file: oversized });
    // @ts-expect-error minimal APIContext stub
    const response = await POST({ request, locals: authedLocals });
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toMatch(/too large/i);
  });

  it("rejects a file with a spoofed image MIME type but non-image bytes (bad magic bytes)", async () => {
    const fake = new Blob([Buffer.from("not actually an image")], { type: "image/jpeg" });
    const request = makeRequest({ folder: "toys", file: fake });
    // @ts-expect-error minimal APIContext stub
    const response = await POST({ request, locals: authedLocals });
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toMatch(/doesn't look like a real/i);
  });

  it("accepts a real, valid PNG and returns a WebP-hosted URL", async () => {
    const request = makeRequest({ folder: "toys", file: await tinyPngBlob() });
    // @ts-expect-error minimal APIContext stub
    const response = await POST({ request, locals: authedLocals });
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.url).toMatch(/^\/uploads\/toys\/[0-9a-f-]{36}\.webp$/);
  });
});
