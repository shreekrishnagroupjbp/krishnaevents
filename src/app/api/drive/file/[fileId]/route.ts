import { NextRequest, NextResponse } from "next/server";
import { Readable } from "node:stream";
import { deleteDriveFile, getDriveClient, isDriveConfigured } from "@/lib/drive/client";
import { API_CORS_HEADERS, verifyCaller } from "@/lib/api-auth";

export const runtime = "nodejs";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: API_CORS_HEADERS });
}

async function fetchPublicDriveStream(fileId: string, range: string | null): Promise<Response | null> {
  const candidates = [
    `https://lh3.googleusercontent.com/d/${encodeURIComponent(fileId)}=w1600`,
    `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w1600`,
    `https://drive.google.com/uc?export=download&id=${encodeURIComponent(fileId)}`,
  ];

  for (const url of candidates) {
    try {
      const res = await fetch(url, {
        headers: range ? { Range: range } : undefined,
        redirect: "follow",
      });
      if (!res.ok || !res.body) continue;
      const contentType = res.headers.get("content-type") || "";
      // Skip Google HTML warning/login pages; only stream actual media bytes
      if (contentType.includes("text/html")) continue;
      return res;
    } catch {
      // try next candidate
    }
  }
  return null;
}

/**
 * GET /api/drive/file/[fileId]
 * Streams an image or video stored in Google Drive (via Drive API or public Drive proxy).
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ fileId: string }> }
) {
  const { fileId } = await context.params;
  const range = req.headers.get("range");

  try {
    if (!isDriveConfigured()) {
      const publicRes = await fetchPublicDriveStream(fileId, range);
      if (!publicRes || !publicRes.body) {
        return NextResponse.json(
          { error: "Unable to load Google Drive file. Ensure the file is shared publicly." },
          { status: 404 }
        );
      }

      const headers = new Headers();
      headers.set(
        "Content-Type",
        publicRes.headers.get("content-type") || "application/octet-stream"
      );
      headers.set("Cache-Control", "public, max-age=3600, s-maxage=86400");
      headers.set("Accept-Ranges", "bytes");
      const contentLength = publicRes.headers.get("content-length");
      const contentRange = publicRes.headers.get("content-range");
      if (contentLength) headers.set("Content-Length", contentLength);
      if (contentRange) headers.set("Content-Range", contentRange);

      return new NextResponse(publicRes.body, {
        status: publicRes.status === 206 ? 206 : 200,
        headers,
      });
    }

    const drive = getDriveClient();
    const meta = await drive.files.get({
      fileId,
      fields: "id, name, mimeType, size",
      supportsAllDrives: true,
    });

    const mediaRes = await drive.files.get(
      { fileId, alt: "media", supportsAllDrives: true },
      {
        responseType: "stream",
        headers: range ? { Range: range } : undefined,
      }
    );

    const webStream = Readable.toWeb(mediaRes.data as Readable) as ReadableStream;
    const headers = new Headers();
    headers.set("Content-Type", meta.data.mimeType || "application/octet-stream");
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
    console.error("Drive stream failed:", err);
    return NextResponse.json(
      { error: "Unable to stream Google Drive file." },
      { status: 404 }
    );
  }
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
