# Deploying Kidz Corner to Vercel

This project deploys to Vercel by connecting the GitHub repo in Vercel's
dashboard — there is no CLI command to run. Follow these steps in order.

## Before you start: Supabase drivers are mandatory here

Vercel serverless functions run on a **read-only filesystem** (except a
non-persistent `/tmp`, which isn't shared across invocations). The local
JSON-file repo (`REPO_DRIVER=json`, the default) and local-disk storage
(`STORAGE_DRIVER=local`, the default) both write to paths inside the
deployed bundle (`data/`, `uploads/`) and **will fail at runtime on
Vercel** — not "not recommended," genuinely broken (writes throw).

Both drivers must be set to `supabase` for this deployment. If that setup
hasn't been done yet, it's a one-time sequence: apply
`supabase/migrations/001_init.sql` against your Supabase project (via its
SQL Editor), run `npm run migrate:supabase` to copy `data/*.json` into the
new tables, then run `npx tsx scripts/setup-supabase-buckets.ts` to create
the Storage buckets. All three are safe to re-run.

## Before you start: rotate the admin password

If the admin password was ever typed into a chat, shared over Slack/email,
or otherwise left in a place that isn't the production secret store, treat
it as burned and generate a new one before going live:

```
npm run admin:setup
```

This overwrites `ADMIN_PASSWORD_HASH` and `SESSION_SECRET` in your local
`.env` — copy the new values into Vercel's environment variables (step 3
below), not the old ones.

## 1. Connect the GitHub repo

1. Push this repo to GitHub if it isn't already there.
2. Go to [vercel.com/new](https://vercel.com/new) and sign in.
3. Click **Import Project**, choose **Import Git Repository**, and select
   this repo.
4. Vercel auto-detects the **Astro** framework preset once it sees
   `@astrojs/vercel` in `package.json` (already installed — see below).

## 2. Build & output settings

With the Astro framework preset detected, leave these as Vercel's
defaults:

- **Build Command:** `npm run build` (runs `astro build`, which picks the
  Vercel adapter automatically — see "Why no adapter changes are needed
  per-environment" below).
- **Output Directory:** leave as detected / blank. `@astrojs/vercel`
  writes to `.vercel/output` using Vercel's Build Output API; you do not
  point Vercel at `dist/` manually.
- **Install Command:** default (`npm install`).
- **Node.js Version:** 22.x or later (this project's `package.json`
  requires `>=22.12.0` — set this under Project Settings → General if
  Vercel's default differs).

### Why no adapter changes are needed per-environment

`astro.config.mjs` picks the adapter based on Vercel's own `VERCEL`
environment variable, which Vercel sets automatically in every build it
runs — nothing to configure:

```js
const adapter = process.env.VERCEL ? vercel() : node({ mode: 'standalone' });
```

Locally, `npm run dev` / `build` / `preview` keep using `@astrojs/node`
exactly as before, unaffected by any of this. On Vercel, the same
`astro build` command automatically produces Vercel serverless functions
instead.

## 3. Environment variables

In the Vercel project → **Settings → Environment Variables**, add each of
these (names only shown here — copy the real values from your local
`.env` / password manager, never from this file or any chat log):

| Variable | Set to |
|---|---|
| `SITE_URL` | Your real production domain, e.g. `https://kidzcorner.ng` — **not** localhost. See the custom-domain note below for why to set this to the *final* domain now, even before DNS is live. |
| `REPO_DRIVER` | `supabase` — required, see above. |
| `STORAGE_DRIVER` | `supabase` — required, see above. |
| `SUPABASE_URL` | Same value as local `.env` (same Supabase project). |
| `SUPABASE_ANON_KEY` | Same value as local `.env`. |
| `SUPABASE_SERVICE_ROLE_KEY` | Same value as local `.env`. Mark it as a "Sensitive" env var in Vercel's UI (hides it from the dashboard after saving). |
| `ADMIN_PASSWORD_HASH` | The **new** hash from `npm run admin:setup` (see rotation note above), not whatever was in `.env` before. |
| `SESSION_SECRET` | The **new** value from the same `npm run admin:setup` run. |
| `ADMIN_EMAIL` | Optional, cosmetic only (shown in the admin UI) — safe to reuse or skip. |

Leave `DATA_DIR` and `UPLOADS_DIR` **unset** — they're only read by the
local JSON/disk drivers, which aren't in use here.

Set all of these for the **Production** environment. If you also want
Vercel's automatic Preview deployments (one per pull request) to work,
add them for **Preview** too — using the same Supabase project is fine
for previews unless you'd rather point previews at a separate Supabase
project later.

## 4. Trigger the first deploy

Once the environment variables are saved, click **Deploy**. Vercel will
run the build and, on success, give you a `*.vercel.app` URL. If the
build fails, check the build log for a missing/misspelled environment
variable first — that's the most common cause.

## 5. First deploy checklist

Work through this on the live `*.vercel.app` URL (or your custom domain,
once attached) before considering the deploy done:

- [ ] **Admin login works** — visit `/admin/login`, sign in with the
      rotated password, confirm the dashboard loads.
- [ ] **A real image upload lands in Supabase Storage** — upload a photo
      anywhere in `/admin` (e.g. Gallery) and confirm it appears in the
      matching Supabase Storage bucket (Supabase dashboard → Storage),
      not as a 404 or a broken image on the page.
- [ ] **Public pages load real data** — Home, Shop, Play & Prices, Parties,
      Events, Gallery, Reviews all show your actual Supabase content, not
      empty states (aside from the Shop's toy catalog, which will show
      "coming soon" until you add non-sample toys — that's expected).
- [ ] **Run a mobile-throttled Lighthouse/PageSpeed check against the live
      URL** — the SEO/performance pass could only measure unthrottled
      localhost; real numbers only come from the deployed site under
      mobile network throttling. Use
      [PageSpeed Insights](https://pagespeed.web.dev/) or Chrome DevTools'
      Lighthouse panel with "Mobile" + a throttling profile selected.
- [ ] **Review the browser console on every public page for CSP
      report-only violations** before ever switching
      `Content-Security-Policy-Report-Only` to an enforcing
      `Content-Security-Policy` in `src/middleware.ts`. Open DevTools →
      Console on Home, About, Play & Prices, Shop, a toy detail page,
      Parties, Events, Gallery, Contact, and check for
      `[Report Only]`-prefixed CSP messages.
- [ ] **Confirm `data/*.json` and `uploads/` in the GitHub repo are
      untouched** — since the site now reads/writes Supabase, nothing
      should ever modify these files again from the live site (they stay
      as seed/backup only).

## 6. Adding a custom domain later

1. In the Vercel project, go to **Settings → Domains** and enter your
   domain (e.g. `kidzcorner.ng`).
2. Vercel shows you the exact DNS records to add — typically either:
   - An **A record** for the root domain (`@`) pointing to Vercel's IP, or
   - A **CNAME record** for a subdomain (e.g. `www`) pointing to
     `cname.vercel-dns.com`.
   Vercel's UI shows the precise values for your domain; add them at
   whichever registrar/DNS provider you bought the domain from.
3. Wait for DNS to propagate (Vercel's dashboard shows a checkmark once it
   verifies the records) and Vercel issues an SSL certificate
   automatically.

**On `SITE_URL` and rebuilds:** attaching the domain itself in Vercel's
dashboard needs no code change or rebuild. But Vite inlines every
non-`PUBLIC_` `import.meta.env` value — `SITE_URL` included — into the
server bundle at build time rather than reading it fresh per request, and
`SITE_URL` drives canonical URLs, Open Graph/Twitter tags, the sitemap,
and JSON-LD. If `SITE_URL` was already
set to the final custom domain in step 3 (recommended), nothing further
is needed — the domain attachment alone is enough. If it was instead left
as the `*.vercel.app` URL, update `SITE_URL` to the real domain and
trigger a redeploy (Vercel Dashboard → Deployments → ⋯ → Redeploy) once
DNS is verified, or those SEO tags will keep pointing at the old URL.

## A note on `npm audit`

Installing `@astrojs/vercel` pulls in a transitive dependency
(`@vercel/routing-utils` → `path-to-regexp`) that `npm audit` flags as
high severity (a ReDoS pattern). The latest `@astrojs/vercel` compatible
with this project's Astro version still depends on it; the next major
version of the adapter requires Astro 5, which would be a downgrade. This
is build-time tooling that processes this project's own static route
definitions, not user-supplied input, so the practical exposure here is
low — but re-run `npm audit` after any future Astro/adapter upgrade to
see if a fixed version has landed.
