import { storage } from "../storage";

/**
 * Deletes an old uploaded image after it's been replaced or removed —
 * call this ONLY after the repo write that stops referencing it has
 * already succeeded. Never deletes anything storage doesn't recognize
 * as one of our own uploads (seed/static assets, external URLs are
 * left alone). `isStillInUse` covers records that can share one image
 * URL (e.g. a duplicated toy) — pass a check that looks for any other
 * remaining reference before the file is actually removed.
 */
export async function cleanupReplacedImage(
  oldUrl: string | null,
  newUrl: string | null,
  isStillInUse?: () => Promise<boolean>,
): Promise<void> {
  if (!oldUrl || oldUrl === newUrl) return;
  if (!storage.isManaged(oldUrl)) return;
  if (isStillInUse && (await isStillInUse())) return;
  await storage.remove(oldUrl);
}
