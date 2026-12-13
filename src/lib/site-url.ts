/**
 * Public origin of the deployed app, without a trailing slash.
 *
 * `next.config.ts` inlines this at build time. It uses `NEXT_PUBLIC_SITE_URL`
 * when that is set. Otherwise it falls back to Netlify's `URL`, which holds
 * the project's main production URL, including on deploy previews. Without
 * either it uses localhost. Safe to import from client and server code.
 */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
