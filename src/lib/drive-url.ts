export function extractDriveFileIdFromUrl(urlOrId?: string | null): string | null {
  if (!urlOrId) return null;
  const trimmed = urlOrId.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z0-9_-]{20,}$/.test(trimmed)) return trimmed;

  const match =
    trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) ||
    trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/) ||
    trimmed.match(/\/api\/drive\/file\/([a-zA-Z0-9_-]+)/) ||
    trimmed.match(/googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/);

  return match ? match[1] : null;
}

/**
 * Resolves any Google Drive link or ID to our same-origin proxy stream (`/api/drive/file/<id>`)
 * so images load reliably across browsers without third-party cookie or hotlink issues.
 */
export function resolveMediaImageUrl(
  rawUrl?: string | null,
  driveFileId?: string | null
): string {
  const id = extractDriveFileIdFromUrl(driveFileId) || extractDriveFileIdFromUrl(rawUrl);
  if (id) {
    return `/api/drive/file/${id}`;
  }
  return (rawUrl || "").trim();
}

export function resolveDriveEmbedUrl(
  rawUrl?: string | null,
  driveFileId?: string | null,
  embedUrl?: string | null
): string | null {
  const id =
    extractDriveFileIdFromUrl(driveFileId) ||
    extractDriveFileIdFromUrl(embedUrl) ||
    extractDriveFileIdFromUrl(rawUrl);
  if (id) {
    return `https://drive.google.com/file/d/${id}/preview`;
  }
  return embedUrl || null;
}

export function resolveDriveViewUrl(
  rawUrl?: string | null,
  driveFileId?: string | null
): string | null {
  const id = extractDriveFileIdFromUrl(driveFileId) || extractDriveFileIdFromUrl(rawUrl);
  if (id) {
    return `https://drive.google.com/file/d/${id}/view`;
  }
  return rawUrl || null;
}
