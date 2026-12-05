import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/metadata";

// robots.txt (#51): public pages can be indexed; member-only pages and the
// API can't. The private pages also send "noindex" themselves.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/dashboard",
        "/profile",
        "/listings/new",
        "/listings/*/edit",
        "/listings/*/request",
        "/design",
      ],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
