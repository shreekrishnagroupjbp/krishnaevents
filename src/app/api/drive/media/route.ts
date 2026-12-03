import { NextRequest, NextResponse } from "next/server";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import { listCollectionViaRest, serializeFirestoreValue } from "@/lib/server-events";
import { extractDriveFileId } from "@/lib/drive/client";
import { API_CORS_HEADERS, verifyCaller } from "@/lib/api-auth";
import type { EventCategory, MediaItem } from "@/types";

export const runtime = "nodejs";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: API_CORS_HEADERS });
}

/**
 * GET /api/drive/media
 * Returns media gallery items stored in Firestore.
 */
export async function GET() {
  try {
    const admin = await getFirebaseAdmin();
    if (admin) {
      const snap = await admin.db
        .collection("media")
        .orderBy("createdAt", "desc")
        .get();

      const items = snap.docs.map((d) => ({
        ...((serializeFirestoreValue(d.data()) as Record<string, unknown>) || {}),
        id: d.id,
      }));
      return NextResponse.json(
        { source: "firestore", items },
        { headers: API_CORS_HEADERS }
      );
    }
  } catch (err) {
    console.warn("GET /api/drive/media admin failed, falling back to REST:", err);
  }

  const items = await listCollectionViaRest<MediaItem>("media", 100);
  items.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  return NextResponse.json(
    { source: items.length > 0 ? "firestore-rest" : "empty", items },
    { headers: API_CORS_HEADERS }
  );
}

/**
 * POST /api/drive/media
 * Allows Flutter Admin App or Web Admin to register an existing Google Drive link into Firestore `media`.
 */
export async function POST(req: NextRequest) {
  try {
    const caller = await verifyCaller(req);
    if (process.env.ADMIN_API_SECRET && !caller.isAdmin && process.env.NODE_ENV === "production") {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401, headers: API_CORS_HEADERS }
      );
    }

    const body = (await req.json()) as Partial<MediaItem> & { driveUrl?: string };
    const rawUrl = body.url || body.driveUrl || "";
    const driveFileId = body.driveFileId || extractDriveFileId(rawUrl) || undefined;
    const type: "photo" | "video" = body.type === "video" ? "video" : "photo";

    if (!rawUrl && !driveFileId) {
      return NextResponse.json(
        { error: "Provide `url`, `driveUrl`, or `driveFileId`." },
        { status: 400, headers: API_CORS_HEADERS }
      );
    }

    const resolvedUrl = driveFileId ? `/api/drive/file/${driveFileId}` : rawUrl;
    const now = new Date().toISOString();
    const id = `med-${Date.now().toString(36)}`;

    const record: MediaItem = {
      id,
      title: body.title || "Krishna Events Moment",
      caption: body.caption || "",
      type,
      occasionTag: (body.occasionTag as EventCategory) || "Kitty Party",
      eventId: body.eventId,
      eventName: body.eventName,
      driveFileId,
      url: resolvedUrl,
      embedUrl: driveFileId
        ? `https://drive.google.com/file/d/${driveFileId}/preview`
        : body.embedUrl,
      thumbnailUrl:
        body.thumbnailUrl ||
        (driveFileId && type === "video"
          ? `https://drive.google.com/thumbnail?id=${driveFileId}&sz=w1200`
          : resolvedUrl),
      showInHero: Boolean(body.showInHero) && type === "photo",
      capturedDate: body.capturedDate || now.slice(0, 10),
      uploadedBy: caller.email || caller.uid || "admin",
      createdAt: now,
    };

    const savedAdmin = await getFirebaseAdmin();
    if (savedAdmin) {
      await savedAdmin.db.collection("media").doc(id).set(record);
    }

    return NextResponse.json(
      { success: true, item: record },
      { status: 201, headers: API_CORS_HEADERS }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save media record" },
      { status: 500, headers: API_CORS_HEADERS }
    );
  }
}
