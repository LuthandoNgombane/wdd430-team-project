import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/metadata";

// robots.txt (#51): only the API is blocked. Member-only pages don't need to
// be: signed-out visitors (search engines included) are redirected to sign in,
// so they can't be indexed anyway, and blocking them would make Lighthouse
// report "Page is blocked from indexing" (an SEO failure) on those pages.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/"],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
