/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    /** Set by src/middleware.ts for every /admin and /api/admin request; null when there's no valid session. */
    session: import("./lib/auth").Session | null;
    /** Per-request nonce set by src/middleware.ts for public pages, used on the few inline <script> tags they ship so the report-only CSP can allow exactly those and nothing else. */
    cspNonce: string;
  }
}
