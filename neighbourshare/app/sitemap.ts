import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getDb } from "@/lib/db";
import { siteUrl } from "@/lib/metadata";

type Row = { id: string; updated: Date | string };

// sitemap.xml (#51): public pages only (home, Browse, active listings and the
// members who have them). Listings change all the time, so this reads the
// database on each request instead of being fixed when the site is built.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const base = siteUrl();
  const db = getDb();
  const [listings, members] = await Promise.all([
    db.query<Row>(
      `SELECT id, created_at AS updated FROM listings
       WHERE status = 'active' ORDER BY created_at DESC`,
    ),
    db.query<Row>(
      `SELECT u.id, max(l.created_at) AS updated
       FROM users u JOIN listings l ON l.owner_id = u.id AND l.status = 'active'
       WHERE u.status = 'active'
       GROUP BY u.id`,
    ),
  ]);
  const at = (value: Date | string) => new Date(value);

  return [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/listings`, changeFrequency: "daily", priority: 0.9 },
    ...listings.rows.map((l) => ({
      url: `${base}/listings/${l.id}`,
      lastModified: at(l.updated),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...members.rows.map((m) => ({
      url: `${base}/members/${m.id}`,
      lastModified: at(m.updated),
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
  ];
}
