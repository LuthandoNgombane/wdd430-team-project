import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  // Put metadata from generateMetadata (listing and member pages) in <head>
  // for every visitor instead of streaming it into <body>. Lighthouse only
  // reads <head>, so streamed descriptions failed its SEO "meta description"
  // check (#51). Costs one short wait for the same query the page already runs.
  htmlLimitedBots: /.*/,
  images: {
    // Listing photos uploaded to Vercel Blob (#19). Keep in sync with
    // PHOTO_HOST in lib/listings/validate.ts.
    remotePatterns: [
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
    ],
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
