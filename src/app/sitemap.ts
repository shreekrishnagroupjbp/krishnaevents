import type { MetadataRoute } from "next";
import { resolveMediaImageUrl } from "@/lib/drive-url";
import { getPublicSiteKnowledge } from "@/lib/server-events";
import { resolveSiteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";

function safeDate(value?: string): Date {
  if (!value) return new Date();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

function toAbsoluteUrl(baseUrl: string, pathOrUrl?: string): string | null {
  if (!pathOrUrl) return null;
  const trimmed = pathOrUrl.trim();
  if (!trimmed || trimmed.startsWith("data:")) return null;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  return `${baseUrl}${trimmed.startsWith("/") ? "" : "/"}${trimmed}`;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [baseUrl, { events }] = await Promise.all([
    resolveSiteUrl(),
    getPublicSiteKnowledge(),
  ]);

  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${baseUrl}/gallery`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/developed-by`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];

  const eventRoutes: MetadataRoute.Sitemap = events
    .filter((event) => event.status !== "cancelled" && (event.slug || event.id))
    .map((event) => {
      const slugOrId = encodeURIComponent(event.slug || event.id);
      const isActive = event.status === "upcoming" || event.status === "ongoing";
      const resolvedCover = event.coverImageUrl
        ? toAbsoluteUrl(baseUrl, resolveMediaImageUrl(event.coverImageUrl))
        : null;

      return {
        url: `${baseUrl}/events/${slugOrId}`,
        lastModified: safeDate(event.createdAt),
        changeFrequency: isActive ? "daily" : "monthly",
        priority: isActive ? 0.9 : 0.6,
        ...(resolvedCover ? { images: [resolvedCover] } : {}),
      };
    });

  return [...staticRoutes, ...eventRoutes];
}
