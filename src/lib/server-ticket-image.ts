import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import JsBarcode from "jsbarcode";
import { extractDriveFileIdFromUrl } from "@/lib/drive-url";
import { formatEventDate, formatINR } from "@/lib/format";
import type { Registration } from "@/types";

let cachedLogoDataUri: string | null | undefined;

function getLogoDataUri(): string | null {
  if (cachedLogoDataUri !== undefined) return cachedLogoDataUri;
  try {
    const logoPath = path.join(process.cwd(), "public", "logo", "logo.png");
    const buf = readFileSync(logoPath);
    cachedLogoDataUri = `data:image/png;base64,${buf.toString("base64")}`;
  } catch {
    cachedLogoDataUri = null;
  }
  return cachedLogoDataUri;
}

async function fetchCoverDataUri(coverUrl?: string): Promise<string | null> {
  if (!coverUrl) return null;
  const driveId = extractDriveFileIdFromUrl(coverUrl);
  const candidates = driveId
    ? [
        `https://lh3.googleusercontent.com/d/${encodeURIComponent(driveId)}=w1200`,
        `https://drive.google.com/thumbnail?id=${encodeURIComponent(driveId)}&sz=w1200`,
      ]
    : [coverUrl];

  const primaryUrl = candidates[0];
  if (!primaryUrl.startsWith("http://") && !primaryUrl.startsWith("https://")) {
    try {
      const localPath = path.join(
        process.cwd(),
        "public",
        primaryUrl.replace(/^\/+/, "")
      );
      const buf = readFileSync(localPath);
      const ext = path.extname(localPath).toLowerCase();
      const mime = ext === ".png" ? "image/png" : "image/jpeg";
      return `data:${mime};base64,${buf.toString("base64")}`;
    } catch {
      return null;
    }
  }

  for (const targetUrl of candidates) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(targetUrl, {
        signal: controller.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        },
      });
      clearTimeout(timer);
      if (!res.ok) continue;
      const contentType = res.headers.get("content-type") || "image/jpeg";
      if (!contentType.startsWith("image/")) continue;
      const arrayBuffer = await res.arrayBuffer();
      const buf = Buffer.from(arrayBuffer);
      return `data:${contentType};base64,${buf.toString("base64")}`;
    } catch {
      // try next candidate
    }
  }
  return null;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function truncateText(text: string, maxChars: number): string {
  const clean = text.trim();
  if (clean.length <= maxChars) return clean;
  return `${clean.slice(0, Math.max(0, maxChars - 1)).trimEnd()}…`;
}

function wrapLines(text: string, maxCharsPerLine: number, maxLines = 2): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];

  const lines: string[] = [];
  let current = "";
  for (let i = 0; i < words.length; i++) {
    const candidate = current ? `${current} ${words[i]}` : words[i];
    if (candidate.length > maxCharsPerLine && current) {
      lines.push(current);
      if (lines.length >= maxLines) {
        lines[maxLines - 1] = truncateText(
          `${lines[maxLines - 1]} ${words.slice(i).join(" ")}`,
          maxCharsPerLine
        );
        return lines;
      }
      current = words[i];
    } else {
      current = candidate;
    }
  }
  if (current) {
    lines.push(truncateText(current, maxCharsPerLine));
  }
  return lines.slice(0, maxLines);
}

type Code128EncoderCtor = new (
  data: string,
  options: { flat?: boolean }
) => { valid: () => boolean; encode: () => { data: string } };

function buildCode128SvgBars(
  codeValue: string,
  boxX: number,
  boxY: number,
  boxW: number,
  barH: number
): string {
  const getModule = (JsBarcode as unknown as { getModule: (name: string) => Code128EncoderCtor }).getModule;
  const CODE128 = getModule("CODE128");
  const encoder = new CODE128(codeValue, { flat: true });
  if (!encoder.valid()) {
    return "";
  }
  const bits: string = encoder.encode().data;
  const paddingX = 24;
  const availableW = boxW - paddingX * 2;
  const barWidth = Math.min(3.4, availableW / bits.length);
  const totalW = bits.length * barWidth;
  const startX = boxX + (boxW - totalW) / 2;

  const rects: string[] = [];
  let runStart = -1;

  for (let i = 0; i <= bits.length; i++) {
    const isBar = i < bits.length && bits[i] === "1";
    if (isBar && runStart === -1) {
      runStart = i;
    } else if (!isBar && runStart !== -1) {
      const x = (startX + runStart * barWidth).toFixed(2);
      const w = ((i - runStart) * barWidth).toFixed(2);
      rects.push(`<rect x="${x}" y="${boxY}" width="${w}" height="${barH}" fill="#1C1917" />`);
      runStart = -1;
    }
  }

  return rects.join("");
}

/**
 * Renders a crisp 900x1480 PNG Entry Pass for email attachment & direct download.
 */
export async function generateTicketPngBuffer(
  reg: Pick<
    Registration,
    | "id"
    | "eventTitle"
    | "eventDate"
    | "eventTime"
    | "eventVenue"
    | "eventCategory"
    | "eventCoverUrl"
    | "candidateName"
    | "seats"
    | "amountPaid"
    | "transactionId"
  >
): Promise<Buffer> {
  const width = 900;
  const height = 1480;
  const cardX = 36;
  const cardY = 36;
  const cardW = width - 72; // 828
  const cardH = height - 72; // 1408
  const stubY = 1070;

  const logoUri = getLogoDataUri();
  const coverUri = await fetchCoverDataUri(reg.eventCoverUrl);

  const titleLines = wrapLines(reg.eventTitle || "Krishna Events Gathering", 32, 2);
  const venueLines = wrapLines(reg.eventVenue || "Jabalpur", 48, 2);
  const formattedDate = formatEventDate(reg.eventDate);
  const feeText = reg.amountPaid > 0 ? formatINR(reg.amountPaid) : "Complimentary";
  const admitText = `${reg.seats} ${reg.seats > 1 ? "Guests" : "Guest"}`;
  const refLabel = reg.transactionId ? "TRANSACTION REFERENCE" : "HOST CONTACT";
  const refValue = reg.transactionId
    ? truncateText(reg.transactionId, 38)
    : "Kajal Vishwakarma • +91 94796 27275";

  const barcodeBars = buildCode128SvgBars(reg.id, cardX + 55, stubY + 86, cardW - 110, 120);

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="topBg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFFDF9"/>
      <stop offset="100%" stop-color="#F8EFEA"/>
    </linearGradient>
    <linearGradient id="stubBg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#7A1C4B"/>
      <stop offset="100%" stop-color="#551133"/>
    </linearGradient>
    <linearGradient id="coverFallback" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#EADCD4"/>
      <stop offset="100%" stop-color="#D8BFB1"/>
    </linearGradient>
    <clipPath id="cardClip">
      <rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="38"/>
    </clipPath>
    <clipPath id="logoClip">
      <rect x="${cardX + 36}" y="${cardY + 40}" width="84" height="84" rx="20"/>
    </clipPath>
    <clipPath id="coverClip">
      <rect x="${cardX + 36}" y="${cardY + 196}" width="${cardW - 72}" height="270" rx="24"/>
    </clipPath>
  </defs>

  <rect x="0" y="0" width="${width}" height="${height}" fill="#FFFDF9"/>

  <g clip-path="url(#cardClip)">
    <rect x="${cardX}" y="${cardY}" width="${cardW}" height="${stubY - cardY}" fill="url(#topBg)"/>

    <!-- Header -->
    <rect x="${cardX}" y="${cardY}" width="${cardW}" height="162" fill="#7A1C4B"/>
    <rect x="${cardX}" y="${cardY + 162}" width="${cardW}" height="6" fill="#C89B3C"/>

    <rect x="${cardX + 36}" y="${cardY + 40}" width="84" height="84" rx="20" fill="#FFFDF9"/>
    ${
      logoUri
        ? `<image href="${logoUri}" x="${cardX + 36}" y="${cardY + 40}" width="84" height="84" clip-path="url(#logoClip)" preserveAspectRatio="xMidYMid slice"/>`
        : ""
    }

    <text x="${cardX + 140}" y="${cardY + 68}" fill="#F8EFEA" font-family="Arial, Helvetica, sans-serif" font-size="18" font-weight="600">KRISHNA EVENTS • JABALPUR</text>
    <text x="${cardX + 140}" y="${cardY + 114}" fill="#FFFFFF" font-family="Georgia, serif" font-size="35" font-weight="700">Official Entry Pass</text>

    <rect x="${cardX + cardW - 220}" y="${cardY + 56}" width="184" height="48" rx="24" fill="#2E6F40"/>
    <text x="${cardX + cardW - 128}" y="${cardY + 86}" fill="#FFFFFF" font-family="Arial, Helvetica, sans-serif" font-size="17" font-weight="700" text-anchor="middle">CONFIRMED</text>

    <!-- Cover Banner -->
    <rect x="${cardX + 36}" y="${cardY + 196}" width="${cardW - 72}" height="270" rx="24" fill="url(#coverFallback)"/>
    ${
      coverUri
        ? `<image href="${coverUri}" x="${cardX + 36}" y="${cardY + 196}" width="${cardW - 72}" height="270" clip-path="url(#coverClip)" preserveAspectRatio="xMidYMid slice"/>`
        : ""
    }
    <rect x="${cardX + 36}" y="${cardY + 196}" width="${cardW - 72}" height="270" rx="24" fill="none" stroke="#EADCD4" stroke-width="3"/>

    <rect x="${cardX + 54}" y="${cardY + 214}" width="230" height="38" rx="19" fill="#FFFDF9" fill-opacity="0.95"/>
    <text x="${cardX + 74}" y="${cardY + 239}" fill="#7A1C4B" font-family="Arial, Helvetica, sans-serif" font-size="15" font-weight="700">${escapeXml(
      truncateText((reg.eventCategory || "CELEBRATION").toUpperCase(), 20)
    )}</text>

    <!-- Title & Event Info -->
    <text x="${cardX + 36}" y="${cardY + 520}" fill="#1C1917" font-family="Georgia, serif" font-size="38" font-weight="700">${escapeXml(
      titleLines[0] || ""
    )}</text>
    ${
      titleLines[1]
        ? `<text x="${cardX + 36}" y="${cardY + 566}" fill="#1C1917" font-family="Georgia, serif" font-size="38" font-weight="700">${escapeXml(
            titleLines[1]
          )}</text>`
        : ""
    }

    <text x="${cardX + 36}" y="${cardY + (titleLines[1] ? 614 : 576)}" fill="#57534E" font-family="Arial, Helvetica, sans-serif" font-size="21" font-weight="600">${escapeXml(
      `${formattedDate}   •   ${reg.eventTime || ""}`
    )}</text>
    <text x="${cardX + 36}" y="${cardY + (titleLines[1] ? 648 : 612)}" fill="#57534E" font-family="Arial, Helvetica, sans-serif" font-size="20" font-weight="500">${escapeXml(
      venueLines[0] || ""
    )}</text>
    ${
      venueLines[1]
        ? `<text x="${cardX + 36}" y="${cardY + (titleLines[1] ? 678 : 642)}" fill="#57534E" font-family="Arial, Helvetica, sans-serif" font-size="20" font-weight="500">${escapeXml(
            venueLines[1]
          )}</text>`
        : ""
    }

    <!-- Guest Details Box -->
    <rect x="${cardX + 36}" y="${cardY + 706}" width="${cardW - 72}" height="296" rx="24" fill="#FFFDF9" stroke="#EADCD4" stroke-width="2"/>

    <text x="${cardX + 66}" y="${cardY + 750}" fill="#57534E" font-family="Arial, Helvetica, sans-serif" font-size="14" font-weight="700">GUEST NAME</text>
    <text x="${cardX + 66}" y="${cardY + 784}" fill="#1C1917" font-family="Arial, Helvetica, sans-serif" font-size="24" font-weight="700">${escapeXml(
      truncateText(reg.candidateName || "Guest", 24)
    )}</text>

    <text x="${cardX + cardW / 2 + 12}" y="${cardY + 750}" fill="#57534E" font-family="Arial, Helvetica, sans-serif" font-size="14" font-weight="700">ADMIT</text>
    <text x="${cardX + cardW / 2 + 12}" y="${cardY + 784}" fill="#1C1917" font-family="Arial, Helvetica, sans-serif" font-size="24" font-weight="700">${escapeXml(
      admitText
    )}</text>

    <text x="${cardX + 66}" y="${cardY + 840}" fill="#57534E" font-family="Arial, Helvetica, sans-serif" font-size="14" font-weight="700">PASS NUMBER</text>
    <text x="${cardX + 66}" y="${cardY + 874}" fill="#7A1C4B" font-family="Arial, Helvetica, sans-serif" font-size="24" font-weight="700">${escapeXml(
      reg.id
    )}</text>

    <text x="${cardX + cardW / 2 + 12}" y="${cardY + 840}" fill="#57534E" font-family="Arial, Helvetica, sans-serif" font-size="14" font-weight="700">ENTRY FEE</text>
    <text x="${cardX + cardW / 2 + 12}" y="${cardY + 874}" fill="#1C1917" font-family="Arial, Helvetica, sans-serif" font-size="24" font-weight="700">${escapeXml(
      feeText
    )}</text>

    <text x="${cardX + 66}" y="${cardY + 930}" fill="#57534E" font-family="Arial, Helvetica, sans-serif" font-size="14" font-weight="700">${refLabel}</text>
    <text x="${cardX + 66}" y="${cardY + 964}" fill="#1C1917" font-family="Arial, Helvetica, sans-serif" font-size="22" font-weight="700">${escapeXml(
      refValue
    )}</text>

    <!-- Bottom Stub -->
    <rect x="${cardX}" y="${stubY}" width="${cardW}" height="${cardY + cardH - stubY}" fill="url(#stubBg)"/>
    <text x="${width / 2}" y="${stubY + 46}" fill="#F8EFEA" font-family="Arial, Helvetica, sans-serif" font-size="17" font-weight="700" text-anchor="middle">SHOW THIS PASS AT VENUE ENTRY</text>

    <rect x="${cardX + 55}" y="${stubY + 68}" width="${cardW - 110}" height="218" rx="22" fill="#FFFDF9"/>
    ${barcodeBars}
    <text x="${width / 2}" y="${stubY + 252}" fill="#1C1917" font-family="Courier New, monospace" font-size="24" font-weight="700" text-anchor="middle">${escapeXml(
      reg.id
    )}</text>

    <text x="${width / 2}" y="${cardY + cardH - 34}" fill="#EADCD4" font-family="Arial, Helvetica, sans-serif" font-size="17" font-weight="600" text-anchor="middle">Krishna Events • Kajal Vishwakarma • +91 94796 27275</text>
  </g>

  <rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="38" fill="none" stroke="#EADCD4" stroke-width="3"/>
  <line x1="${cardX + 26}" y1="${stubY}" x2="${cardX + cardW - 26}" y2="${stubY}" stroke="#FFFDF9" stroke-width="3" stroke-dasharray="12 12"/>
  <circle cx="${cardX}" cy="${stubY}" r="22" fill="#FFFDF9"/>
  <circle cx="${cardX + cardW}" cy="${stubY}" r="22" fill="#FFFDF9"/>
</svg>`;

  const bundledFontPath = path.join(
    process.cwd(),
    "src",
    "assets",
    "fonts",
    "Geist-Regular.ttf"
  );
  const fontFiles = existsSync(bundledFontPath) ? [bundledFontPath] : [];

  const { Resvg } = await import("@resvg/resvg-js");
  const resvg = new Resvg(svg, {
    fitTo: { mode: "width", value: width },
    font: {
      fontFiles,
      loadSystemFonts: true,
      ...(fontFiles.length > 0 ? { defaultFontFamily: "Geist" } : {}),
    },
  });
  const rendered = resvg.render();
  return Buffer.from(rendered.asPng());
}
