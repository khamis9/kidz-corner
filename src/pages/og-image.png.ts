import type { APIRoute } from "astro";
import sharp from "sharp";
import { repo } from "../lib/repo";

const WIDTH = 1200;
const HEIGHT = 630;
// Matches --color-cream (#FFF8EF) in src/styles/global.css.
const CREAM = { r: 255, g: 248, b: 239 };
const INK = "#211A26";

// In-memory only: regenerating this is cheap enough per-process, and it
// naturally busts whenever the owner changes the logo (new settings read
// on every request, cache keyed by the logo URL itself).
let cached: { key: string; buffer: Buffer } | null = null;

function escapeXml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/**
 * Reads the logo's bytes through the site's own public URL rather than
 * touching the filesystem directly — this endpoint has no business
 * knowing whether a logo lives in public/ or in the (currently local,
 * later Supabase) uploads storage, only that it's servable at this URL.
 */
async function fetchLogoBytes(logoUrl: string, origin: string): Promise<Buffer | null> {
  try {
    const url = /^https?:\/\//i.test(logoUrl) ? logoUrl : new URL(logoUrl, origin).toString();
    const res = await fetch(url);
    if (!res.ok) return null;
    return Buffer.from(await res.arrayBuffer());
  } catch {
    return null;
  }
}

async function buildOgImage(businessName: string, logoUrl: string | null, origin: string): Promise<Buffer> {
  const background = sharp({
    create: { width: WIDTH, height: HEIGHT, channels: 3, background: CREAM },
  });

  const logoBytes = logoUrl ? await fetchLogoBytes(logoUrl, origin) : null;

  if (logoBytes) {
    const resizedLogo = await sharp(logoBytes)
      .resize({ width: 520, height: 520, fit: "inside", withoutEnlargement: true })
      .toBuffer();
    const { width = 520, height = 520 } = await sharp(resizedLogo).metadata();
    const left = Math.round((WIDTH - width) / 2);
    const top = Math.round((HEIGHT - height) / 2);
    return background.composite([{ input: resizedLogo, left, top }]).png().toBuffer();
  }

  // No logo yet: a plain, honest cream card with the business name — never
  // fabricated imagery, just a graceful fallback until the owner uploads one.
  const svg = `<svg width="${WIDTH}" height="${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
    <text x="50%" y="50%" font-family="sans-serif" font-size="72" font-weight="700" fill="${INK}" text-anchor="middle" dominant-baseline="middle">${escapeXml(businessName)}</text>
  </svg>`;
  return background.composite([{ input: Buffer.from(svg) }]).png().toBuffer();
}

export const GET: APIRoute = async ({ url }) => {
  const settings = await repo.getSettings();
  const cacheKey = settings.logo_url ?? "no-logo";

  if (!cached || cached.key !== cacheKey) {
    const buffer = await buildOgImage(settings.business_name, settings.logo_url, url.origin);
    cached = { key: cacheKey, buffer };
  }

  return new Response(new Uint8Array(cached.buffer), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=3600",
    },
  });
};
