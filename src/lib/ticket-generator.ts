"use client";

import JsBarcode from "jsbarcode";
import { resolveMediaImageUrl } from "./drive-url";
import { formatEventDate, formatINR } from "./format";
import type { Registration } from "@/types";

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 2
): number {
  const words = text.split(" ");
  let line = "";
  let lineCount = 0;
  let currentY = y;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      line = words[i];
      currentY += lineHeight;
      lineCount++;
      if (lineCount >= maxLines - 1) {
        const rest = words.slice(i).join(" ");
        let trimmed = rest;
        while (ctx.measureText(trimmed + "…").width > maxWidth && trimmed.length > 0) {
          trimmed = trimmed.slice(0, -1);
        }
        ctx.fillText(trimmed.length < rest.length ? `${trimmed}…` : trimmed, x, currentY);
        return currentY + lineHeight;
      }
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
    currentY += lineHeight;
  }
  return currentY;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Generates a mobile-first PORTRAIT (900x1540) celebratory Krishna Events pass
 * with crisp typography, logo, event preview, and entry barcode.
 */
export async function downloadCelebrationTicketPng(reg: Registration): Promise<void> {
  const width = 900;
  const height = 1540;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to generate ticket image.");

  // Warm Ivory backdrop
  ctx.fillStyle = "#FFFDF9";
  ctx.fillRect(0, 0, width, height);

  const cardX = 36;
  const cardY = 36;
  const cardW = width - 72; // 828
  const cardH = height - 72; // 1468
  const stubY = 1110;

  // Soft outer shadow
  ctx.save();
  ctx.shadowColor = "rgba(122, 28, 75, 0.16)";
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 12;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 38);
  ctx.fillStyle = "#FFFDF9";
  ctx.fill();
  ctx.restore();

  // Clip inside ticket card
  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 38);
  ctx.clip();

  // Top pass body background
  const topGrad = ctx.createLinearGradient(cardX, cardY, cardX, stubY);
  topGrad.addColorStop(0, "#FFFDF9");
  topGrad.addColorStop(1, "#F8EFEA");
  ctx.fillStyle = topGrad;
  ctx.fillRect(cardX, cardY, cardW, stubY - cardY);

  // Royal Plum header band
  const headerH = 165;
  ctx.fillStyle = "#7A1C4B";
  ctx.fillRect(cardX, cardY, cardW, headerH);

  // Gold accent ribbon
  ctx.fillStyle = "#C89B3C";
  ctx.fillRect(cardX, cardY + headerH, cardW, 6);

  // Logo inside header
  const logoImg = await loadImage("/logo/logo.png");
  const logoSize = 84;
  const logoX = cardX + 36;
  const logoY = cardY + 40;
  ctx.save();
  drawRoundedRect(ctx, logoX, logoY, logoSize, logoSize, 20);
  ctx.fillStyle = "#FFFDF9";
  ctx.fill();
  ctx.clip();
  if (logoImg) {
    ctx.drawImage(logoImg, logoX, logoY, logoSize, logoSize);
  }
  ctx.restore();

  // Brand title & confirmed pill
  ctx.fillStyle = "#F8EFEA";
  ctx.font = "600 18px 'Plus Jakarta Sans', Arial, sans-serif";
  ctx.fillText("KRISHNA EVENTS • JABALPUR", logoX + logoSize + 20, cardY + 68);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 36px 'Fraunces', Georgia, serif";
  ctx.fillText("Official Entry Pass", logoX + logoSize + 20, cardY + 114);

  drawRoundedRect(ctx, cardX + cardW - 220, cardY + 56, 184, 50, 25);
  ctx.fillStyle = "#2E6F40";
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 18px 'Plus Jakarta Sans', Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("✓ CONFIRMED", cardX + cardW - 128, cardY + 87);
  ctx.textAlign = "left";

  // Cover Image Banner
  const imgX = cardX + 36;
  const imgY = cardY + headerH + 34;
  const imgW = cardW - 72;
  const imgH = 290;
  const coverImg = reg.eventCoverUrl
    ? await loadImage(resolveMediaImageUrl(reg.eventCoverUrl))
    : null;

  ctx.save();
  drawRoundedRect(ctx, imgX, imgY, imgW, imgH, 26);
  ctx.clip();
  if (coverImg) {
    ctx.drawImage(coverImg, imgX, imgY, imgW, imgH);
  } else {
    ctx.fillStyle = "#EADCD4";
    ctx.fillRect(imgX, imgY, imgW, imgH);
  }
  ctx.restore();

  drawRoundedRect(ctx, imgX, imgY, imgW, imgH, 26);
  ctx.strokeStyle = "#EADCD4";
  ctx.lineWidth = 3;
  ctx.stroke();

  // Category pill overlaid on cover image
  drawRoundedRect(ctx, imgX + 18, imgY + 18, 210, 40, 20);
  ctx.fillStyle = "rgba(255, 253, 249, 0.94)";
  ctx.fill();
  ctx.fillStyle = "#7A1C4B";
  ctx.font = "bold 16px 'Plus Jakarta Sans', Arial, sans-serif";
  ctx.fillText(reg.eventCategory.toUpperCase(), imgX + 38, imgY + 44);

  // Event Title & Schedule
  const contentX = cardX + 36;
  const contentW = cardW - 72;
  let cursorY = imgY + imgH + 54;

  ctx.fillStyle = "#1C1917";
  ctx.font = "bold 40px 'Fraunces', Georgia, serif";
  cursorY = wrapText(ctx, reg.eventTitle, contentX, cursorY, contentW, 48, 2);

  cursorY += 10;
  ctx.fillStyle = "#57534E";
  ctx.font = "600 22px 'Plus Jakarta Sans', Arial, sans-serif";
  ctx.fillText(`📅  ${formatEventDate(reg.eventDate)}   •   ${reg.eventTime}`, contentX, cursorY);

  cursorY += 38;
  cursorY = wrapText(ctx, `📍  ${reg.eventVenue}`, contentX, cursorY, contentW, 30, 2);

  // Guest Details Card
  const boxY = Math.max(cursorY + 14, cardY + 755);
  const boxH = stubY - boxY - 34;
  drawRoundedRect(ctx, contentX, boxY, contentW, boxH, 24);
  ctx.fillStyle = "#FFFDF9";
  ctx.fill();
  ctx.strokeStyle = "#EADCD4";
  ctx.lineWidth = 2;
  ctx.stroke();

  const drawField = (label: string, value: string, x: number, y: number, maxW: number) => {
    ctx.fillStyle = "#57534E";
    ctx.font = "600 15px 'Plus Jakarta Sans', Arial, sans-serif";
    ctx.fillText(label.toUpperCase(), x, y);
    ctx.fillStyle = "#1C1917";
    ctx.font = "bold 24px 'Plus Jakarta Sans', Arial, sans-serif";
    wrapText(ctx, value, x, y + 34, maxW, 28, 1);
  };

  const col1X = contentX + 28;
  const col2X = contentX + contentW / 2 + 12;
  const colW = contentW / 2 - 42;

  drawField("Guest Name", reg.candidateName, col1X, boxY + 46, colW);
  drawField(
    "Admit",
    `${reg.seats} ${reg.seats > 1 ? "Guests" : "Guest"}`,
    col2X,
    boxY + 46,
    colW
  );

  drawField("Pass Number", reg.id, col1X, boxY + 136, colW);
  drawField(
    "Entry Fee",
    reg.amountPaid > 0 ? formatINR(reg.amountPaid) : "Complimentary",
    col2X,
    boxY + 136,
    colW
  );

  if (reg.transactionId) {
    drawField("Transaction Reference", reg.transactionId, col1X, boxY + 226, contentW - 56);
  } else {
    drawField("Host Contact", "Kajal Vishwakarma • +91 94796 27275", col1X, boxY + 226, contentW - 56);
  }

  // Bottom Royal Plum Ticket Stub with Barcode
  const stubGrad = ctx.createLinearGradient(cardX, stubY, cardX, cardY + cardH);
  stubGrad.addColorStop(0, "#7A1C4B");
  stubGrad.addColorStop(1, "#551133");
  ctx.fillStyle = stubGrad;
  ctx.fillRect(cardX, stubY, cardW, cardY + cardH - stubY);

  ctx.textAlign = "center";
  const centerX = width / 2;

  ctx.fillStyle = "#F8EFEA";
  ctx.font = "bold 17px 'Plus Jakarta Sans', Arial, sans-serif";
  ctx.fillText("SHOW THIS PASS AT VENUE ENTRY", centerX, stubY + 48);

  // Barcode White Card
  const bcBoxW = cardW - 110;
  const bcBoxH = 225;
  const bcBoxX = centerX - bcBoxW / 2;
  const bcBoxY = stubY + 72;
  drawRoundedRect(ctx, bcBoxX, bcBoxY, bcBoxW, bcBoxH, 24);
  ctx.fillStyle = "#FFFDF9";
  ctx.fill();

  const barcodeCanvas = document.createElement("canvas");
  JsBarcode(barcodeCanvas, reg.id, {
    format: "CODE128",
    lineColor: "#1C1917",
    background: "#FFFDF9",
    width: 3.2,
    height: 125,
    displayValue: true,
    font: "monospace",
    fontSize: 24,
    fontOptions: "bold",
    margin: 10,
  });

  const maxBcW = bcBoxW - 44;
  const scale = Math.min(1, maxBcW / barcodeCanvas.width);
  const drawW = barcodeCanvas.width * scale;
  const drawH = barcodeCanvas.height * scale;
  ctx.drawImage(
    barcodeCanvas,
    centerX - drawW / 2,
    bcBoxY + (bcBoxH - drawH) / 2,
    drawW,
    drawH
  );

  ctx.fillStyle = "#EADCD4";
  ctx.font = "600 17px 'Plus Jakarta Sans', Arial, sans-serif";
  ctx.fillText("Krishna Events • Kajal Vishwakarma • +91 94796 27275", centerX, cardY + cardH - 36);
  ctx.textAlign = "left";

  ctx.restore();

  // Ticket Card Border
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 38);
  ctx.strokeStyle = "#EADCD4";
  ctx.lineWidth = 3;
  ctx.stroke();

  // Horizontal Perforated Divider Line + Side Notches
  ctx.save();
  ctx.strokeStyle = "#FFFDF9";
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 12]);
  ctx.beginPath();
  ctx.moveTo(cardX + 26, stubY);
  ctx.lineTo(cardX + cardW - 26, stubY);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = "#FFFDF9";
  ctx.beginPath();
  ctx.arc(cardX, stubY, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cardX + cardW, stubY, 22, 0, Math.PI * 2);
  ctx.fill();

  const dataUrl = canvas.toDataURL("image/png", 1.0);
  const link = document.createElement("a");
  link.download = `Krishna-Events-Pass-${reg.id}.png`;
  link.href = dataUrl;
  link.click();
}
