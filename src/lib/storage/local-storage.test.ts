import { mkdtemp, rm, readFile } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { localFileStorage } from "./local-storage";

let tempDir: string;

beforeEach(async () => {
  tempDir = await mkdtemp(path.join(os.tmpdir(), "kidz-corner-uploads-"));
  vi.stubEnv("UPLOADS_DIR", tempDir);
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(tempDir, { recursive: true, force: true });
});

describe("upload", () => {
  it("writes the buffer as a <uuid>.webp file under the given folder and returns a matching url/path", async () => {
    const result = await localFileStorage.upload({ data: Buffer.from("fake-image-bytes"), folder: "toys" });
    expect(result.url).toMatch(/^\/uploads\/toys\/[0-9a-f-]{36}\.webp$/);
    expect(result.path).toBe(result.url.replace("/uploads/", ""));

    const written = await readFile(path.join(tempDir, result.path));
    expect(written.toString()).toBe("fake-image-bytes");
  });

  it("rejects a folder outside the allow-list", async () => {
    // @ts-expect-error deliberately invalid folder for the runtime check
    await expect(localFileStorage.upload({ data: Buffer.from("x"), folder: "../../etc" })).rejects.toThrow();
  });

  it("ignores originalName for the stored filename", async () => {
    const result = await localFileStorage.upload({
      data: Buffer.from("x"),
      folder: "misc",
      originalName: "../../../etc/passwd.png",
    });
    expect(result.path).toMatch(/^misc\/[0-9a-f-]{36}\.webp$/);
  });

  it("writes variant files alongside the original when given", async () => {
    const result = await localFileStorage.upload({
      data: Buffer.from("full-size"),
      folder: "toys",
      variants: { 400: Buffer.from("400w"), 800: Buffer.from("800w") },
    });
    const base = result.path.replace(/\.webp$/, "");
    expect((await readFile(path.join(tempDir, `${base}-400.webp`))).toString()).toBe("400w");
    expect((await readFile(path.join(tempDir, `${base}-800.webp`))).toString()).toBe("800w");
  });

  it("writes only the variants actually given, not both unconditionally", async () => {
    const result = await localFileStorage.upload({
      data: Buffer.from("full-size"),
      folder: "toys",
      variants: { 400: Buffer.from("400w") },
    });
    const base = result.path.replace(/\.webp$/, "");
    await expect(readFile(path.join(tempDir, `${base}-800.webp`))).rejects.toThrow();
  });
});

describe("isManaged", () => {
  it("is true for a URL this storage would have produced", async () => {
    const { url } = await localFileStorage.upload({ data: Buffer.from("x"), folder: "gallery" });
    expect(localFileStorage.isManaged(url)).toBe(true);
  });

  it("is true for the bare storage-relative path form too", async () => {
    const { path: relPath } = await localFileStorage.upload({ data: Buffer.from("x"), folder: "gallery" });
    expect(localFileStorage.isManaged(relPath)).toBe(true);
  });

  it("is false for a seed/static asset like /brand/logo.jpg", () => {
    expect(localFileStorage.isManaged("/brand/logo.jpg")).toBe(false);
  });

  it("is false for an external URL", () => {
    expect(localFileStorage.isManaged("https://example.com/photo.jpg")).toBe(false);
  });

  it("is false for a path traversal attempt", () => {
    expect(localFileStorage.isManaged("/uploads/toys/../../../etc/passwd")).toBe(false);
    expect(localFileStorage.isManaged("toys/../../secret.webp")).toBe(false);
  });

  it("is false for an unknown folder name", () => {
    expect(localFileStorage.isManaged("/uploads/not-a-real-folder/00000000-0000-0000-0000-000000000000.webp")).toBe(
      false,
    );
  });

  it("is false for a filename that isn't a uuid.webp", () => {
    expect(localFileStorage.isManaged("/uploads/toys/my-photo.webp")).toBe(false);
    expect(localFileStorage.isManaged("/uploads/toys/00000000-0000-0000-0000-000000000000.png")).toBe(false);
  });

  it("is false for empty input", () => {
    expect(localFileStorage.isManaged("")).toBe(false);
  });
});

describe("remove", () => {
  it("deletes a managed file", async () => {
    const { url, path: relPath } = await localFileStorage.upload({ data: Buffer.from("x"), folder: "hero" });
    await localFileStorage.remove(url);
    await expect(readFile(path.join(tempDir, relPath))).rejects.toThrow();
  });

  it("does not throw when the file is already gone", async () => {
    const { url } = await localFileStorage.upload({ data: Buffer.from("x"), folder: "hero" });
    await localFileStorage.remove(url);
    await expect(localFileStorage.remove(url)).resolves.toBeUndefined();
  });

  it("is a no-op (never throws, never touches disk) for an unmanaged path", async () => {
    await expect(localFileStorage.remove("/brand/logo.jpg")).resolves.toBeUndefined();
    await expect(localFileStorage.remove("../../../etc/passwd")).resolves.toBeUndefined();
    await expect(localFileStorage.remove("https://example.com/x.jpg")).resolves.toBeUndefined();
  });

  it("deletes the 400w/800w variants alongside the original", async () => {
    const { url, path: relPath } = await localFileStorage.upload({
      data: Buffer.from("x"),
      folder: "toys",
      variants: { 400: Buffer.from("400w"), 800: Buffer.from("800w") },
    });
    const base = relPath.replace(/\.webp$/, "");
    await localFileStorage.remove(url);
    await expect(readFile(path.join(tempDir, `${base}-400.webp`))).rejects.toThrow();
    await expect(readFile(path.join(tempDir, `${base}-800.webp`))).rejects.toThrow();
  });

  it("removing an image with no variants never throws even though it tries to delete them", async () => {
    const { url } = await localFileStorage.upload({ data: Buffer.from("x"), folder: "toys" });
    await expect(localFileStorage.remove(url)).resolves.toBeUndefined();
  });
});

describe("variantUrl", () => {
  it("returns the <uuid>-<width>.webp URL for a managed image", async () => {
    const { url, path: relPath } = await localFileStorage.upload({ data: Buffer.from("x"), folder: "toys" });
    const base = relPath.replace(/\.webp$/, "");
    expect(localFileStorage.variantUrl(url, 400)).toBe(`/uploads/${base}-400.webp`);
    expect(localFileStorage.variantUrl(url, 800)).toBe(`/uploads/${base}-800.webp`);
  });

  it("accepts the bare storage-relative path form too", async () => {
    const { path: relPath } = await localFileStorage.upload({ data: Buffer.from("x"), folder: "gallery" });
    const base = relPath.replace(/\.webp$/, "");
    expect(localFileStorage.variantUrl(relPath, 400)).toBe(`/uploads/${base}-400.webp`);
  });

  it("returns the original unchanged for a seed/static asset", () => {
    expect(localFileStorage.variantUrl("/brand/logo.jpg", 400)).toBe("/brand/logo.jpg");
  });

  it("returns the original unchanged for an external URL", () => {
    expect(localFileStorage.variantUrl("https://example.com/photo.jpg", 800)).toBe("https://example.com/photo.jpg");
  });

  it("is pure — computes the variant URL even when no variant file exists on disk", async () => {
    // Uploaded with no variants at all (simulating an image from before this feature existed).
    const { url, path: relPath } = await localFileStorage.upload({ data: Buffer.from("x"), folder: "toys" });
    const base = relPath.replace(/\.webp$/, "");
    // Still returns a well-formed variant URL — never throws, never touches disk itself.
    expect(localFileStorage.variantUrl(url, 400)).toBe(`/uploads/${base}-400.webp`);
  });
});
