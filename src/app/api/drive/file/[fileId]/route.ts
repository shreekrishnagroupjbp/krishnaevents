import { NextRequest, NextResponse } from "next/server";
import { Readable } from "node:stream";
import { deleteDriveFile, getDriveClient, isDriveConfigured } from "@/lib/drive/client";
import { API_CORS_HEADERS, verifyCaller } from "@/lib/api-auth";

export const runtime = "nodejs";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: API_CORS_HEADERS });
}

const MAX_PROXY_BYTES = 4 * 1024 * 1024; // Stay safely under Vercel's 4.5 MB response payload limit

function buildPublicRedirectResponse(fileId: string, isRangeOrVideo: boolean) {
  const encodedId = encodeURIComponent(fileId);
  const target = isRangeOrVideo
    ? `https://drive.google.com/uc?export=download&id=${encodedId}`
    : `https://lh3.googleusercontent.com/d/${encodedId}=w1600`;
  const res = NextResponse.redirect(target, 307);
  res.headers.set("Cache-Control", "no-store");
  return res;
}

async function fetchPublicDriveStream(
  fileId: string,
  range: string | null
): Promise<Response | null> {
  const encodedId = encodeURIComponent(fileId);
  const candidates = range
    ? [
        `https://drive.google.com/uc?export=download&id=${encodedId}`,
        `https://lh3.googleusercontent.com/d/${encodedId}=w1600`,
      ]
    : [
        `https://lh3.googleusercontent.com/d/${encodedId}=w1600`,
        `https://drive.google.com/thumbnail?id=${encodedId}&sz=w1600`,
        `https://drive.google.com/uc?export=download&id=${encodedId}`,
      ];

  for (const url of candidates) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const headers: Record<string, string> = {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Accept: "image/*,video/*,*/*;q=0.8",
      };
      if (range) headers.Range = range;

      const res = await fetch(url, {
        headers,
        redirect: "follow",
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok || !res.body) continue;
      const contentType = (res.headers.get("content-type") || "").toLowerCase();
      // Skip Google HTML warning/login/rate-limit pages; only stream actual media bytes
      if (
        !contentType ||
        contentType.includes("text/html") ||
        contentType.includes("application/json")
      ) {
        continue;
      }
      return res;
    } catch {
      clearTimeout(timer);
      // try next candidate
    }
  }
  return null;
}

/**
 * GET /api/drive/file/[fileId]
 * Streams an image or video stored in Google Drive (via Drive API or public Drive proxy),
 * falling back to direct Google CDN redirect if serverless IP streaming is blocked.
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ fileId: string }> }
) {
  const { fileId } = await context.params;
  if (!fileId) {
    return NextResponse.json({ error: "Missing fileId" }, { status: 400 });
  }
  const range = req.headers.get("range");

  if (isDriveConfigured()) {
    try {
      const drive = await getDriveClient();
      const meta = await drive.files.get({
        fileId,
        fields: "id, name, mimeType, size",
        supportsAllDrives: true,
      });

      const sizeBytes = Number(meta.data.size || 0);
      const mimeType = meta.data.mimeType || "application/octet-stream";
      if (!range && sizeBytes > MAX_PROXY_BYTES) {
        return buildPublicRedirectResponse(fileId, !mimeType.startsWith("image/"));
      }

      const mediaRes = await drive.files.get(
        { fileId, alt: "media", supportsAllDrives: true },
        {
          responseType: "stream",
          headers: range ? { Range: range } : undefined,
        }
      );

      const webStream = Readable.toWeb(mediaRes.data as Readable) as ReadableStream;
      const headers = new Headers();
      headers.set("Content-Type", mimeType);
      headers.set("Cache-Control", "public, max-age=3600, s-maxage=86400");
      headers.set("Accept-Ranges", "bytes");

      const contentRange = (mediaRes.headers as Record<string, string>)["content-range"];
      const contentLength = (mediaRes.headers as Record<string, string>)["content-length"];
      if (contentRange) headers.set("Content-Range", contentRange);
      if (contentLength) headers.set("Content-Length", contentLength);

      return new NextResponse(webStream, {
        status: range && contentRange ? 206 : 200,
        headers,
      });
    } catch (err) {
      console.warn("Drive API stream failed, falling back to public stream:", err);
    }
  }

  try {
    const publicRes = await fetchPublicDriveStream(fileId, range);
    if (publicRes && publicRes.body) {
      const contentType = publicRes.headers.get("content-type") || "application/octet-stream";
      const contentLength = publicRes.headers.get("content-length");
      const contentRange = publicRes.headers.get("content-range");

      if (!range && contentLength && Number(contentLength) > MAX_PROXY_BYTES) {
        return buildPublicRedirectResponse(fileId, !contentType.startsWith("image/"));
      }

      const headers = new Headers();
      headers.set("Content-Type", contentType);
      headers.set("Cache-Control", "public, max-age=3600, s-maxage=86400");
      headers.set("Accept-Ranges", "bytes");
      if (contentLength) headers.set("Content-Length", contentLength);
      if (contentRange) headers.set("Content-Range", contentRange);

      return new NextResponse(publicRes.body, {
        status: publicRes.status === 206 ? 206 : 200,
        headers,
      });
    }
  } catch (err) {
    console.warn("Public Drive stream failed, redirecting to Google CDN:", err);
  }

  return buildPublicRedirectResponse(fileId, Boolean(range));
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ fileId: string }> }
) {
  try {
    const caller = await verifyCaller(req);
    if (process.env.ADMIN_API_SECRET && !caller.isAdmin) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401, headers: API_CORS_HEADERS }
      );
    }

    if (!isDriveConfigured()) {
      return NextResponse.json(
        { error: "Google Drive API is not configured." },
        { status: 503, headers: API_CORS_HEADERS }
      );
    }

    const { fileId } = await context.params;
    await deleteDriveFile(fileId);
    return NextResponse.json(
      { success: true, deletedFileId: fileId },
      { headers: API_CORS_HEADERS }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Delete failed" },
      { status: 500, headers: API_CORS_HEADERS }
    );
  }
}
