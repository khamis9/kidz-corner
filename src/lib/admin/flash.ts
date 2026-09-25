import type { AstroCookies } from "astro";

export type FlashType = "success" | "error" | "info";

export interface Flash {
  type: FlashType;
  message: string;
}

const FLASH_COOKIE_NAME = "admin_flash";

/**
 * Sets a one-time flash message, read (and deleted) by AdminLayout on the
 * very next request. Used after a form POST redirects back to a GET page —
 * no client JS required. maxAge is short since it should never survive
 * past that one redirect.
 */
export function setFlash(cookies: AstroCookies, flash: Flash, isProd: boolean): void {
  cookies.set(FLASH_COOKIE_NAME, JSON.stringify(flash), {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/admin",
    maxAge: 30,
  });
}

/** Reads and immediately clears the flash cookie, so it only ever renders once. */
export function readAndClearFlash(cookies: AstroCookies): Flash | null {
  const raw = cookies.get(FLASH_COOKIE_NAME)?.value;
  if (!raw) {
    return null;
  }
  cookies.delete(FLASH_COOKIE_NAME, { path: "/admin" });

  try {
    const parsed = JSON.parse(raw);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      typeof parsed.message === "string" &&
      (parsed.type === "success" || parsed.type === "error" || parsed.type === "info")
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}
