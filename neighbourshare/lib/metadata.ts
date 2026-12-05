// Helpers for page metadata (titles, descriptions, link previews), #51.
// No server-only imports, so they can be tested directly (tests/metadata.test.mjs).

/** Search engines show about 155–160 characters of a description. */
export const DESCRIPTION_LIMIT = 160;

/**
 * Collapses whitespace and shortens text to fit a meta description,
 * cutting at a word boundary and adding "…" when it was too long.
 */
export function summarize(text: string, limit = DESCRIPTION_LIMIT): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= limit) return clean;
  const cut = clean.slice(0, limit - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > limit * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:·–-]+$/, "")}…`;
}

/**
 * The site's public address, used as the base for absolute URLs in link
 * previews and the sitemap. On Vercel this comes from the production domain;
 * locally it falls back to the dev server.
 */
export function siteUrl(
  env: Record<string, string | undefined> = process.env,
): string {
  const host = env.NEXT_PUBLIC_SITE_URL || env.VERCEL_PROJECT_PRODUCTION_URL;
  if (!host) return "http://localhost:3000";
  return (host.startsWith("http") ? host : `https://${host}`).replace(
    /\/+$/,
    "",
  );
}
