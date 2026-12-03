import { Readable } from "node:stream";
import type { drive_v3 } from "googleapis";

export type DriveFolderCategory = "events" | "gallery" | "payments";

function normalizeDrivePrivateKey(raw?: string): string | undefined {
  if (!raw) return undefined;
  let key = raw.trim();
  if (
    (key.startsWith('"') && key.endsWith('"')) ||
    (key.startsWith("'") && key.endsWith("'"))
  ) {
    key = key.slice(1, -1);
  }
  return key.replace(/\\\\n/g, "\n").replace(/\\n/g, "\n").replace(/\r\n/g, "\n");
}

export function isDriveConfigured(): boolean {
  const email = (process.env.GOOGLE_DRIVE_CLIENT_EMAIL || "").trim().toLowerCase();
  return Boolean(
    email.endsWith(".gserviceaccount.com") &&
      normalizeDrivePrivateKey(process.env.GOOGLE_DRIVE_PRIVATE_KEY)
  );
}

export function getDriveFolderId(category: DriveFolderCategory): string | undefined {
  switch (category) {
    case "events":
      return process.env.GOOGLE_DRIVE_EVENTS_FOLDER_ID || process.env.GOOGLE_DRIVE_GALLERY_FOLDER_ID;
    case "payments":
      return process.env.GOOGLE_DRIVE_PAYMENTS_FOLDER_ID || process.env.GOOGLE_DRIVE_EVENTS_FOLDER_ID;
    case "gallery":
    default:
      return process.env.GOOGLE_DRIVE_GALLERY_FOLDER_ID;
  }
}

export async function getDriveClient(): Promise<drive_v3.Drive> {
  const clientEmail = process.env.GOOGLE_DRIVE_CLIENT_EMAIL?.trim();
  const privateKey = normalizeDrivePrivateKey(process.env.GOOGLE_DRIVE_PRIVATE_KEY);

  if (!clientEmail || !privateKey) {
    throw new Error(
      "Google Drive API is not configured. Set GOOGLE_DRIVE_CLIENT_EMAIL and GOOGLE_DRIVE_PRIVATE_KEY."
    );
  }

  const { google } = await import("googleapis");
  const auth = new google.auth.JWT({
    email: clientEmail,
    key: privateKey,
    scopes: ["https://www.googleapis.com/auth/drive"],
  });

  return google.drive({ version: "v3", auth });
}

export interface UploadedDriveFile {
  fileId: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  proxyUrl: string;
  webViewLink: string;
  directDownloadUrl: string;
  embedUrl: string;
  thumbnailUrl: string;
}

export async function uploadBufferToDrive(params: {
  buffer: Buffer;
  fileName: string;
  mimeType: string;
  category: DriveFolderCategory;
}): Promise<UploadedDriveFile> {
  const drive = await getDriveClient();
  const folderId = getDriveFolderId(params.category);

  const res = await drive.files.create({
    requestBody: {
      name: params.fileName,
      parents: folderId ? [folderId] : undefined,
    },
    media: {
      mimeType: params.mimeType,
      body: Readable.from(params.buffer),
    },
    fields: "id, name, mimeType, size, webViewLink, webContentLink",
    supportsAllDrives: true,
  });

  const fileId = res.data.id;
  if (!fileId) {
    throw new Error("Google Drive did not return a file ID.");
  }

  // Make file readable via link so web gallery & mobile app can render it
  await drive.permissions.create({
    fileId,
    requestBody: {
      role: "reader",
      type: "anyone",
    },
    supportsAllDrives: true,
  });

  return {
    fileId,
    name: res.data.name || params.fileName,
    mimeType: res.data.mimeType || params.mimeType,
    sizeBytes: Number(res.data.size || params.buffer.length),
    proxyUrl: `/api/drive/file/${fileId}`,
    webViewLink:
      res.data.webViewLink || `https://drive.google.com/file/d/${fileId}/view`,
    directDownloadUrl:
      res.data.webContentLink ||
      `https://drive.google.com/uc?export=download&id=${fileId}`,
    embedUrl: `https://drive.google.com/file/d/${fileId}/preview`,
    thumbnailUrl: `https://drive.google.com/thumbnail?id=${fileId}&sz=w1200`,
  };
}

export async function deleteDriveFile(fileId: string): Promise<void> {
  const drive = await getDriveClient();
  await drive.files.delete({
    fileId,
    supportsAllDrives: true,
  });
}

export function extractDriveFileId(urlOrId: string): string | null {
  if (!urlOrId) return null;
  if (/^[a-zA-Z0-9_-]{20,}$/.test(urlOrId)) return urlOrId;
  const match =
    urlOrId.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) ||
    urlOrId.match(/[?&]id=([a-zA-Z0-9_-]+)/) ||
    urlOrId.match(/\/api\/drive\/file\/([a-zA-Z0-9_-]+)/);
  return match ? match[1] : null;
}
