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

/**
 * Progressively falls back through direct Google Drive image CDN URLs when the
 * same-origin proxy fails. Returns true if a fallback URL was applied, false
 * once all candidates are exhausted.
 */
export function handleDriveImageError(
  img: HTMLImageElement,
  rawUrl?: string | null,
  driveFileId?: string | null
): boolean {
  const id =
    extractDriveFileIdFromUrl(driveFileId) ||
    extractDriveFileIdFromUrl(rawUrl) ||
    extractDriveFileIdFromUrl(img.currentSrc || img.src);
  if (!id) return false;

  const encodedId = encodeURIComponent(id);
  const fallbacks = [
    `https://lh3.googleusercontent.com/d/${encodedId}=w1600`,
    `https://drive.google.com/thumbnail?id=${encodedId}&sz=w1600`,
  ];

  const step = Number(img.dataset.driveFallbackStep || "0");
  if (step >= fallbacks.length) return false;

  img.dataset.driveFallbackStep = String(step + 1);
  img.referrerPolicy = "no-referrer";
  img.src = fallbacks[step];
  return true;
}
