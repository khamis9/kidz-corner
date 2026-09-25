import { describe, expect, it } from "vitest";
import { detectImageType, MAX_IMAGE_DIMENSION, MAX_UPLOAD_BYTES } from "./image-validation";

describe("detectImageType", () => {
  it("recognizes a real JPEG signature", () => {
    const buf = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
    expect(detectImageType(buf)).toBe("image/jpeg");
  });

  it("recognizes a real PNG signature", () => {
    const buf = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
    expect(detectImageType(buf)).toBe("image/png");
  });

  it("recognizes a real WebP signature (RIFF....WEBP)", () => {
    const buf = Buffer.concat([
      Buffer.from("RIFF", "ascii"),
      Buffer.from([0x00, 0x00, 0x00, 0x00]), // file size, irrelevant to detection
      Buffer.from("WEBP", "ascii"),
    ]);
    expect(detectImageType(buf)).toBe("image/webp");
  });

  it("rejects a file with a spoofed .jpg extension but no real JPEG bytes", () => {
    const fakeJpeg = Buffer.from("<html><script>alert(1)</script></html>", "utf-8");
    expect(detectImageType(fakeJpeg)).toBeNull();
  });

  it("rejects an SVG (never an allowed type here, since it can carry scripts)", () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>', "utf-8");
    expect(detectImageType(svg)).toBeNull();
  });

  it("rejects an empty buffer", () => {
    expect(detectImageType(Buffer.alloc(0))).toBeNull();
  });

  it("rejects a too-short buffer that can't contain any full signature", () => {
    expect(detectImageType(Buffer.from([0xff, 0xd8]))).toBeNull();
  });

  it("rejects a RIFF file that isn't WEBP (e.g. a WAV audio file)", () => {
    const wav = Buffer.concat([
      Buffer.from("RIFF", "ascii"),
      Buffer.from([0x00, 0x00, 0x00, 0x00]),
      Buffer.from("WAVE", "ascii"),
    ]);
    expect(detectImageType(wav)).toBeNull();
  });
});

describe("upload limits", () => {
  it("caps uploads at 8MB", () => {
    expect(MAX_UPLOAD_BYTES).toBe(8 * 1024 * 1024);
  });

  it("caps image dimensions at 6000px", () => {
    expect(MAX_IMAGE_DIMENSION).toBe(6000);
  });
});
