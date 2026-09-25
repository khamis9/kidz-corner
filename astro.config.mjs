// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';
import node from '@astrojs/node';
import vercel from '@astrojs/vercel';

// Vercel doesn't run a persistent Node server — @astrojs/node's standalone
// server, which local dev/build/preview use, has nothing to listen there.
// Vercel sets its own VERCEL env var in every build it runs, so this picks
// @astrojs/vercel (which compiles routes into Vercel serverless functions
// instead) automatically on Vercel, with zero effect on local
// `npm run dev`/`build`/`preview`, which keep using the Node adapter
// exactly as before.
const adapter = process.env.VERCEL ? vercel() : node({ mode: 'standalone' });

// https://astro.build/config
export default defineConfig({
  output: 'server',
  site: process.env.SITE_URL || 'http://localhost:4321',

  vite: {
    plugins: [tailwindcss()]
  },

  adapter
});