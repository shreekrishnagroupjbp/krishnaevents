import { NextRequest, NextResponse } from "next/server";
import {
  isDriveConfigured,
  uploadBufferToDrive,
  type DriveFolderCategory,
} from "@/lib/drive/client";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import { API_CORS_HEADERS, verifyCaller } from "@/lib/api-auth";
import type { EventCategory } from "@/types";

export const runtime = "nodejs";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: API_CORS_HEADERS });
}

export async function POST(req: NextRequest) {
  try {
    const caller = await verifyCaller(req);
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Missing multipart `file` field." },
        { status: 400, headers: API_CORS_HEADERS }
      );
    }

    const rawCategory = String(formData.get("category") || "gallery");
    const category: DriveFolderCategory =
      rawCategory === "events" || rawCategory === "payments"
        ? rawCategory
        : "gallery";

    const adminSecretConfigured = Boolean(process.env.ADMIN_API_SECRET);
    if (
      category !== "payments" &&
      adminSecretConfigured &&
      !caller.isAdmin &&
      process.env.NODE_ENV === "production"
    ) {
      return NextResponse.json(
        { error: "Unauthorized. Provide x-admin-secret or admin Firebase Bearer token." },
        { status: 401, headers: API_CORS_HEADERS }
      );
    }

    if (!isDriveConfigured()) {
      return NextResponse.json(
        {
          error:
            "Google Drive API credentials are not configured on the server.",
          code: "DRIVE_NOT_CONFIGURED",
        },
        { status: 503, headers: API_CORS_HEADERS }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const mimeType = file.type || "application/octet-stream";
    const fileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;

    const uploaded = await uploadBufferToDrive({
      buffer,
      fileName,
      mimeType,
      category,
    });

    const saveToGallery = String(formData.get("saveToGallery") || "false") === "true";
    const mediaType: "photo" | "video" = mimeType.startsWith("video/")
      ? "video"
      : "photo";

    let mediaDocId: string | null = null;
    if (saveToGallery) {
      const admin = await getFirebaseAdmin();
      if (admin) {
        const docId = `med-${Date.now().toString(36)}`;
        const now = new Date().toISOString();
        await admin.db.collection("media").doc(docId).set({
          id: docId,
          title: String(formData.get("title") || file.name),
          caption: String(formData.get("caption") || ""),
          type: mediaType,
          occasionTag: (String(formData.get("occasionTag") || "Kitty Party") as EventCategory),
          eventId: formData.get("eventId") ? String(formData.get("eventId")) : undefined,
          eventName: formData.get("eventName") ? String(formData.get("eventName")) : undefined,
          driveFileId: uploaded.fileId,
          url: uploaded.proxyUrl,
          embedUrl: uploaded.embedUrl,
          thumbnailUrl:
            mediaType === "photo" ? uploaded.proxyUrl : uploaded.thumbnailUrl,
          capturedDate: now.slice(0, 10),
          uploadedBy: caller.email || caller.uid || "admin",
          createdAt: now,
        });
        mediaDocId = docId;
      }
    }

    return NextResponse.json(
      {
        success: true,
        mediaDocId,
        mediaType,
        file: uploaded,
      },
      { status: 201, headers: API_CORS_HEADERS }
    );
  } catch (err) {
    console.error("Drive upload failed:", err);
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Failed to upload to Google Drive",
      },
      { status: 500, headers: API_CORS_HEADERS }
    );
  }
}
