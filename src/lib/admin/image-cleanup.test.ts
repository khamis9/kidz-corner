import { beforeEach, describe, expect, it, vi } from "vitest";
import { cleanupReplacedImage } from "./image-cleanup";
import { storage } from "../storage";

vi.mock("../storage", () => ({
  storage: {
    isManaged: vi.fn(),
    remove: vi.fn(),
  },
}));

const mockedIsManaged = vi.mocked(storage.isManaged);
const mockedRemove = vi.mocked(storage.remove);

beforeEach(() => {
  mockedIsManaged.mockReset();
  mockedRemove.mockReset();
});

describe("cleanupReplacedImage", () => {
  it("does nothing when there was no old image", async () => {
    await cleanupReplacedImage(null, "/uploads/toys/new.webp");
    expect(mockedRemove).not.toHaveBeenCalled();
  });

  it("does nothing when the URL didn't actually change", async () => {
    await cleanupReplacedImage("/uploads/toys/same.webp", "/uploads/toys/same.webp");
    expect(mockedRemove).not.toHaveBeenCalled();
  });

  it("does nothing when the old URL isn't a managed upload (seed/static asset)", async () => {
    mockedIsManaged.mockReturnValue(false);
    await cleanupReplacedImage("/brand/logo.jpg", "/uploads/toys/new.webp");
    expect(mockedRemove).not.toHaveBeenCalled();
  });

  it("removes the old managed image when it's been replaced", async () => {
    mockedIsManaged.mockReturnValue(true);
    await cleanupReplacedImage("/uploads/toys/old.webp", "/uploads/toys/new.webp");
    expect(mockedRemove).toHaveBeenCalledWith("/uploads/toys/old.webp");
  });

  it("removes the old managed image when it's been cleared (new is null)", async () => {
    mockedIsManaged.mockReturnValue(true);
    await cleanupReplacedImage("/uploads/toys/old.webp", null);
    expect(mockedRemove).toHaveBeenCalledWith("/uploads/toys/old.webp");
  });

  it("skips deletion when another record is still using the same image", async () => {
    mockedIsManaged.mockReturnValue(true);
    await cleanupReplacedImage("/uploads/toys/shared.webp", "/uploads/toys/new.webp", async () => true);
    expect(mockedRemove).not.toHaveBeenCalled();
  });

  it("deletes when the isStillInUse check reports no other user", async () => {
    mockedIsManaged.mockReturnValue(true);
    await cleanupReplacedImage("/uploads/toys/old.webp", "/uploads/toys/new.webp", async () => false);
    expect(mockedRemove).toHaveBeenCalledWith("/uploads/toys/old.webp");
  });
});
