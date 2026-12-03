import type { MetadataRoute } from "next";
import { resolveSiteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const baseUrl = await resolveSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/events/", "/gallery", "/developed-by"],
        disallow: ["/api/", "/my-tickets", "/profile"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
