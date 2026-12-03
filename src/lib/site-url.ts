import { headers } from "next/headers";
import { getFirebaseAdmin } from "@/lib/firebase/admin";

function normalizeOrigin(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) return null;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

/**
 * Resolves the canonical public base URL for sitemap, robots.txt, and links.
 * Priority:
 * 1. NEXT_PUBLIC_SITE_URL env var
 * 2. Request Host / X-Forwarded-Host headers (dynamic per deployment)
 * 3. Firestore app_config/site.siteUrl
 * 4. Default production URL fallback
 */
export async function resolveSiteUrl(): Promise<string> {
  const envUrl = normalizeOrigin(process.env.NEXT_PUBLIC_SITE_URL);
  if (envUrl) return envUrl;

  try {
    const hdrs = await headers();
    const forwardedHost = hdrs.get("x-forwarded-host")?.split(",")[0]?.trim();
    const host = forwardedHost || hdrs.get("host")?.trim();
    if (host) {
      const forwardedProto = hdrs.get("x-forwarded-proto")?.split(",")[0]?.trim();
      const isLocal =
        host.startsWith("localhost") ||
        host.startsWith("127.0.0.1") ||
        host.startsWith("0.0.0.0");
      const proto = forwardedProto || (isLocal ? "http" : "https");
      return `${proto}://${host}`.replace(/\/+$/, "");
    }
  } catch {
    // headers() is unavailable outside a request context (e.g. build-time evaluation)
  }

  try {
    const admin = await getFirebaseAdmin();
    if (admin) {
      const snap = await admin.db.collection("app_config").doc("site").get();
      const storedUrl = normalizeOrigin(
        (snap.data() as { siteUrl?: string } | undefined)?.siteUrl
      );
      if (storedUrl) return storedUrl;
    }
  } catch {
    // ignore Firestore lookup issues
  }

  return (
    normalizeOrigin(process.env.URL) ||
    normalizeOrigin(process.env.DEPLOY_PRIME_URL) ||
    "http://localhost:3000"
  );
}
