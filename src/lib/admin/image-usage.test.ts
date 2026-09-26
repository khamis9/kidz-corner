import { beforeEach, describe, expect, it, vi } from "vitest";
import { isImageStillInUse } from "./image-usage";
import { repo } from "../repo";

vi.mock("../repo", () => ({
  repo: {
    listToys: vi.fn(),
    listEvents: vi.fn(),
    listGalleryImages: vi.fn(),
    getSettings: vi.fn(),
  },
}));

const mocked = vi.mocked(repo);

const emptySettings = {
  logo_url: null,
  hero_image_url: null,
  about_image_url: null,
  featured_activities: [],
} as any;

beforeEach(() => {
  mocked.listToys.mockResolvedValue([]);
  mocked.listEvents.mockResolvedValue([]);
  mocked.listGalleryImages.mockResolvedValue([]);
  mocked.getSettings.mockResolvedValue(emptySettings);
});

describe("isImageStillInUse", () => {
  it("is false when nothing references the URL", async () => {
    expect(await isImageStillInUse("/uploads/events/a.webp")).toBe(false);
  });

  it("is true when a toy references it", async () => {
    mocked.listToys.mockResolvedValue([{ id: "t1", image_url: "/uploads/events/a.webp", toy_images: [] }] as any);
    expect(await isImageStillInUse("/uploads/events/a.webp")).toBe(true);
  });

  it("is true when a toy's additional photos (toy_images) reference it", async () => {
    mocked.listToys.mockResolvedValue([
      { id: "t1", image_url: null, toy_images: ["/uploads/toys/a.webp"] },
    ] as any);
    expect(await isImageStillInUse("/uploads/toys/a.webp")).toBe(true);
  });

  it("excludes the toy being edited/deleted from its own toy_images usage check", async () => {
    mocked.listToys.mockResolvedValue([
      { id: "t1", image_url: null, toy_images: ["/uploads/toys/a.webp"] },
    ] as any);
    expect(await isImageStillInUse("/uploads/toys/a.webp", { toyId: "t1" })).toBe(false);
  });

  it("still finds a DUPLICATE toy's toy_images using the same image when the original is excluded", async () => {
    mocked.listToys.mockResolvedValue([
      { id: "t1", image_url: null, toy_images: ["/uploads/toys/a.webp"] },
      { id: "t2-copy", image_url: null, toy_images: ["/uploads/toys/a.webp"] },
    ] as any);
    expect(await isImageStillInUse("/uploads/toys/a.webp", { toyId: "t1" })).toBe(true);
  });

  it("is true when another event references it", async () => {
    mocked.listEvents.mockResolvedValue([{ id: "e1", image_url: "/uploads/events/a.webp" }] as any);
    expect(await isImageStillInUse("/uploads/events/a.webp")).toBe(true);
  });

  it("excludes the event being deleted from its own usage check", async () => {
    mocked.listEvents.mockResolvedValue([{ id: "e1", image_url: "/uploads/events/a.webp" }] as any);
    expect(await isImageStillInUse("/uploads/events/a.webp", { eventId: "e1" })).toBe(false);
  });

  it("still finds a DUPLICATE event using the same image when the original is excluded", async () => {
    mocked.listEvents.mockResolvedValue([
      { id: "e1", image_url: "/uploads/events/a.webp" },
      { id: "e2-copy", image_url: "/uploads/events/a.webp" },
    ] as any);
    expect(await isImageStillInUse("/uploads/events/a.webp", { eventId: "e1" })).toBe(true);
  });

  it("is true when a gallery photo references it", async () => {
    mocked.listGalleryImages.mockResolvedValue([{ id: "g1", image_url: "/uploads/events/a.webp" }] as any);
    expect(await isImageStillInUse("/uploads/events/a.webp")).toBe(true);
  });

  it("excludes the gallery image being edited from its own usage check", async () => {
    mocked.listGalleryImages.mockResolvedValue([{ id: "g1", image_url: "/uploads/events/a.webp" }] as any);
    expect(await isImageStillInUse("/uploads/events/a.webp", { galleryImageId: "g1" })).toBe(false);
  });

  it("is true when settings' logo_url references it", async () => {
    mocked.getSettings.mockResolvedValue({ ...emptySettings, logo_url: "/uploads/logo/a.webp" });
    expect(await isImageStillInUse("/uploads/logo/a.webp")).toBe(true);
  });

  it("is true when a featured activity references it", async () => {
    mocked.getSettings.mockResolvedValue({
      ...emptySettings,
      featured_activities: [{ title: "x", description: "y", image_url: "/uploads/misc/a.webp" }],
    });
    expect(await isImageStillInUse("/uploads/misc/a.webp")).toBe(true);
  });
});
