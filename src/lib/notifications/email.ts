import nodemailer, { type SendMailOptions } from "nodemailer";
import { formatDateTime, formatEventDate, formatINR } from "@/lib/format";
import type { Registration } from "@/types";

export function isEmailConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim()
  );
}

function getTransporter() {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  if (!host || !user || !pass) {
    return null;
  }

  const port = Number(process.env.SMTP_PORT || "465");
  const secure = process.env.SMTP_SECURE
    ? process.env.SMTP_SECURE === "true"
    : port === 465;

  return nodemailer.createTransport({
    host,
    port,
    secure,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
    auth: { user, pass },
  });
}

async function sendMailSafely(
  mailOptions: SendMailOptions
): Promise<{ sent: boolean; reason?: string }> {
  const transporter = getTransporter();
  if (!transporter) {
    return { sent: false, reason: "SMTP_NOT_CONFIGURED" };
  }

  try {
    await transporter.sendMail(mailOptions);
    return { sent: true };
  } catch (err) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? String((err as { code?: unknown }).code || "")
        : "";
    const message = err instanceof Error ? err.message : "SMTP delivery error";
    if (
      code === "ESOCKET" ||
      code === "ETIMEDOUT" ||
      code === "ECONNREFUSED" ||
      code === "ECONNRESET" ||
      code === "ENOTFOUND"
    ) {
      return {
        sent: false,
        reason: `Mail server connection timed out or could not be reached (${code}). Check SMTP_HOST/SMTP_PORT settings.`,
      };
    }
    return { sent: false, reason: message };
  }
}

function getFromAddress(): string {
  const user = process.env.SMTP_USER?.trim() || "noreply@krishnaevents.in";
  return process.env.SMTP_FROM?.trim() || `Krishna Events <${user}>`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatBaseUrl(siteUrl?: string): string {
  return (
    siteUrl ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.URL ||
    ""
  ).replace(/\/+$/, "");
}

export async function sendWelcomeEmail(params: {
  email: string;
  displayName: string;
  siteUrl?: string;
}): Promise<{ sent: boolean; reason?: string }> {
  if (!params.email) {
    return { sent: false, reason: "MISSING_EMAIL" };
  }

  const baseUrl = formatBaseUrl(params.siteUrl);
  const safeName = escapeHtml(params.displayName || "Guest");

  return sendMailSafely({
    from: getFromAddress(),
    to: params.email,
    subject: "Welcome to Krishna Events — Your Celebration Journey Begins!",
    html: `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; background: #FFFDF9; padding: 28px 16px; color: #1C1917;">
        <div style="max-width: 580px; margin: 0 auto; background: #F8EFEA; border: 1px solid #EADCD4; border-radius: 24px; overflow: hidden;">
          <div style="background: #7A1C4B; padding: 28px 24px; color: #FFFDF9;">
            <p style="margin: 0; font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase; color: #F8EFEA;">KRISHNA EVENTS • JABALPUR</p>
            <h1 style="margin: 8px 0 0; font-size: 24px; font-family: Georgia, serif;">Welcome, ${safeName}!</h1>
          </div>
          <div style="padding: 26px 24px; background: #FFFDF9;">
            <p style="margin: 0 0 14px; font-size: 15px; line-height: 1.6; color: #1C1917;">
              Thank you for registering with <strong>Krishna Events</strong>. We curate warm kitty parties, sunlit garden picnics, festive mixers, and joyful family celebrations.
            </p>
            <p style="margin: 0 0 22px; font-size: 14px; line-height: 1.6; color: #57534E;">
              Explore upcoming gatherings, reserve seats in seconds, and keep all your official entry passes in one place.
            </p>
            ${
              baseUrl
                ? `<a href="${escapeHtml(baseUrl)}" style="display: inline-block; background: #7A1C4B; color: #FFFFFF; text-decoration: none; font-weight: 700; font-size: 14px; padding: 12px 26px; border-radius: 999px;">
              Explore Upcoming Events
            </a>`
                : ""
            }
            <hr style="border: none; border-top: 1px solid #EADCD4; margin: 26px 0 16px;" />
            <p style="margin: 0; font-size: 12px; color: #57534E;">
              Hosted by <strong>Kajal Vishwakarma</strong> • +91 94796 27275 • Jabalpur
            </p>
          </div>
        </div>
      </div>
    `,
  });
}

export async function sendBookingReceivedEmail(params: {
  registration: Registration;
  siteUrl?: string;
}): Promise<{ sent: boolean; reason?: string }> {
  const reg = params.registration;
  if (!reg.candidateEmail) {
    return { sent: false, reason: "MISSING_RECIPIENT_EMAIL" };
  }

  const baseUrl = formatBaseUrl(params.siteUrl);
  const safeName = escapeHtml(reg.candidateName || "Guest");
  const safeEvent = escapeHtml(reg.eventTitle || "Krishna Events Gathering");
  const safeVenue = escapeHtml(reg.eventVenue || "");
  const safeDate = escapeHtml(formatEventDate(reg.eventDate));
  const safeTime = escapeHtml(reg.eventTime || "");
  const feeText = reg.amountPaid > 0 ? formatINR(reg.amountPaid) : "Complimentary";

  return sendMailSafely({
    from: getFromAddress(),
    to: reg.candidateEmail,
    subject: `Booking Received: ${reg.eventTitle} (${reg.id})`,
    html: `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; background: #FFFDF9; padding: 28px 16px; color: #1C1917;">
        <div style="max-width: 600px; margin: 0 auto; background: #F8EFEA; border: 1px solid #EADCD4; border-radius: 24px; overflow: hidden;">
          <div style="background: #7A1C4B; padding: 26px 24px; color: #FFFDF9;">
            <span style="display: inline-block; background: #C89B3C; color: #1C1917; font-size: 11px; font-weight: 700; padding: 5px 12px; border-radius: 999px; letter-spacing: 0.6px;">BOOKING RECEIVED • VERIFICATION PENDING</span>
            <h1 style="margin: 12px 0 4px; font-size: 24px; font-family: Georgia, serif;">${safeEvent}</h1>
            <p style="margin: 0; font-size: 13px; color: #F8EFEA;">Pass Number: <strong>${escapeHtml(reg.id)}</strong></p>
          </div>
          <div style="padding: 24px; background: #FFFDF9;">
            <p style="margin: 0 0 14px; font-size: 15px; line-height: 1.6;">
              Hi <strong>${safeName}</strong>, thank you for registering! We have received your booking request and payment details.
            </p>
            <table style="width: 100%; border-collapse: collapse; background: #F8EFEA; border: 1px solid #EADCD4; border-radius: 16px; margin-bottom: 18px; font-size: 13px;">
              <tr>
                <td style="padding: 10px 14px; color: #57534E;">Date &amp; Time</td>
                <td style="padding: 10px 14px; font-weight: 700; text-align: right;">${safeDate} • ${safeTime}</td>
              </tr>
              <tr>
                <td style="padding: 10px 14px; color: #57534E; border-top: 1px solid #EADCD4;">Venue</td>
                <td style="padding: 10px 14px; font-weight: 700; text-align: right; border-top: 1px solid #EADCD4;">${safeVenue}</td>
              </tr>
              <tr>
                <td style="padding: 10px 14px; color: #57534E; border-top: 1px solid #EADCD4;">Guests &amp; Entry Fee</td>
                <td style="padding: 10px 14px; font-weight: 700; text-align: right; border-top: 1px solid #EADCD4;">${reg.seats} Seat(s) • ${escapeHtml(feeText)}</td>
              </tr>
              ${
                reg.transactionId
                  ? `<tr>
                      <td style="padding: 10px 14px; color: #57534E; border-top: 1px solid #EADCD4;">Transaction ID</td>
                      <td style="padding: 10px 14px; font-weight: 700; text-align: right; border-top: 1px solid #EADCD4;">${escapeHtml(reg.transactionId)}</td>
                    </tr>`
                  : ""
              }
            </table>
            <p style="margin: 0 0 18px; font-size: 14px; line-height: 1.6; color: #57534E;">
              Once Kajal Vishwakarma verifies your payment, your official downloadable entry pass image will be sent straight to your email and unlocked in <strong>My Passes</strong>.
            </p>
            ${
              baseUrl
                ? `<div style="text-align: center;">
              <a href="${escapeHtml(`${baseUrl}/my-tickets`)}" style="display: inline-block; background: #7A1C4B; color: #FFFFFF; text-decoration: none; font-weight: 700; font-size: 14px; padding: 12px 24px; border-radius: 999px;">
                Check Booking Status
              </a>
            </div>`
                : ""
            }
            <hr style="border: none; border-top: 1px solid #EADCD4; margin: 22px 0 14px;" />
            <p style="margin: 0; font-size: 12px; color: #57534E; text-align: center;">
              Krishna Events • Kajal Vishwakarma • +91 94796 27275
            </p>
          </div>
        </div>
      </div>
    `,
  });
}

export async function sendTicketApprovedEmail(params: {
  registration: Registration;
  siteUrl?: string;
}): Promise<{ sent: boolean; reason?: string }> {
  const reg = params.registration;
  if (!reg.candidateEmail) {
    return { sent: false, reason: "MISSING_RECIPIENT_EMAIL" };
  }

  if (!isEmailConfigured()) {
    return { sent: false, reason: "SMTP_NOT_CONFIGURED" };
  }

  const baseUrl = (
    params.siteUrl ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    ""
  ).replace(/\/+$/, "");

  let ticketPng: Buffer | null = null;
  try {
    const { generateTicketPngBuffer } = await import("@/lib/server-ticket-image");
    ticketPng = await generateTicketPngBuffer(reg);
  } catch (err) {
    console.warn("Ticket PNG generation failed for email, sending without attachment:", err);
  }
  const ticketFilename = `Krishna-Events-Pass-${reg.id}.png`;
  const downloadUrl = baseUrl
    ? `${baseUrl}/api/tickets/${encodeURIComponent(reg.id)}/image?download=1`
    : "";
  const myTicketsUrl = baseUrl ? `${baseUrl}/my-tickets` : "";

  const safeName = escapeHtml(reg.candidateName || "Guest");
  const safeEvent = escapeHtml(reg.eventTitle || "Krishna Events Gathering");
  const safeVenue = escapeHtml(reg.eventVenue || "");
  const safeDate = escapeHtml(formatEventDate(reg.eventDate));
  const safeTime = escapeHtml(reg.eventTime || "");
  const feeText = reg.amountPaid > 0 ? formatINR(reg.amountPaid) : "Complimentary";
  const paymentNote =
    reg.amountPaid > 0
      ? "Your payment has been verified and approved!"
      : "Your event registration has been confirmed!";

  return sendMailSafely({
    from: getFromAddress(),
    to: reg.candidateEmail,
    subject: `Pass Confirmed: ${reg.eventTitle} (${reg.id})`,
    html: `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; background: #FFFDF9; padding: 28px 16px; color: #1C1917;">
        <div style="max-width: 600px; margin: 0 auto; background: #F8EFEA; border: 1px solid #EADCD4; border-radius: 24px; overflow: hidden;">
          <div style="background: #7A1C4B; padding: 26px 24px; color: #FFFDF9;">
            <span style="display: inline-block; background: #2E6F40; color: #FFFFFF; font-size: 11px; font-weight: 700; padding: 5px 12px; border-radius: 999px; letter-spacing: 0.6px;">PAYMENT &amp; PASS APPROVED</span>
            <h1 style="margin: 12px 0 4px; font-size: 24px; font-family: Georgia, serif;">${safeEvent}</h1>
            <p style="margin: 0; font-size: 13px; color: #F8EFEA;">Pass Number: <strong>${escapeHtml(reg.id)}</strong></p>
          </div>

          <div style="padding: 24px; background: #FFFDF9;">
            <p style="margin: 0 0 14px; font-size: 15px; line-height: 1.6;">
              Hi <strong>${safeName}</strong>, ${paymentNote}
            </p>

            <table style="width: 100%; border-collapse: collapse; background: #F8EFEA; border: 1px solid #EADCD4; border-radius: 16px; margin-bottom: 18px; font-size: 13px;">
              <tr>
                <td style="padding: 10px 14px; color: #57534E;">Date &amp; Time</td>
                <td style="padding: 10px 14px; font-weight: 700; text-align: right;">${safeDate} • ${safeTime}</td>
              </tr>
              <tr>
                <td style="padding: 10px 14px; color: #57534E; border-top: 1px solid #EADCD4;">Venue</td>
                <td style="padding: 10px 14px; font-weight: 700; text-align: right; border-top: 1px solid #EADCD4;">${safeVenue}</td>
              </tr>
              <tr>
                <td style="padding: 10px 14px; color: #57534E; border-top: 1px solid #EADCD4;">Guests &amp; Entry Fee</td>
                <td style="padding: 10px 14px; font-weight: 700; text-align: right; border-top: 1px solid #EADCD4;">${reg.seats} Seat(s) • ${escapeHtml(feeText)}</td>
              </tr>
              ${
                reg.transactionId
                  ? `<tr>
                      <td style="padding: 10px 14px; color: #57534E; border-top: 1px solid #EADCD4;">Transaction ID</td>
                      <td style="padding: 10px 14px; font-weight: 700; text-align: right; border-top: 1px solid #EADCD4;">${escapeHtml(reg.transactionId)}</td>
                    </tr>`
                  : ""
              }
            </table>

            ${
              ticketPng
                ? `<div style="margin: 18px 0; text-align: center;">
                    <p style="margin: 0 0 10px; font-size: 13px; font-weight: 700; color: #7A1C4B;">
                      Your Official Entry Pass (Attached &amp; Ready to Download)
                    </p>
                    <img src="cid:krishna-ticket-pass" alt="Krishna Events Entry Pass ${escapeHtml(reg.id)}" style="max-width: 340px; width: 100%; border-radius: 18px; border: 1px solid #EADCD4;" />
                  </div>`
                : ""
            }

            <div style="text-align: center; margin-top: 18px;">
              ${
                downloadUrl
                  ? `<a href="${escapeHtml(downloadUrl)}" style="display: inline-block; background: #2E6F40; color: #FFFFFF; text-decoration: none; font-weight: 700; font-size: 14px; padding: 12px 24px; border-radius: 999px; margin: 4px;">
                      Download Ticket Image (PNG)
                    </a>`
                  : ""
              }
              ${
                myTicketsUrl
                  ? `<a href="${escapeHtml(myTicketsUrl)}" style="display: inline-block; background: #7A1C4B; color: #FFFFFF; text-decoration: none; font-weight: 700; font-size: 14px; padding: 12px 24px; border-radius: 999px; margin: 4px;">
                      View in My Passes
                    </a>`
                  : ""
              }
            </div>

            <p style="margin: 18px 0 0; font-size: 12px; color: #57534E; text-align: center;">
              You can also download the attached <strong>${escapeHtml(ticketFilename)}</strong> file directly from this email and show its barcode at the entry gate.
            </p>
            <hr style="border: none; border-top: 1px solid #EADCD4; margin: 22px 0 14px;" />
            <p style="margin: 0; font-size: 12px; color: #57534E; text-align: center;">
              Krishna Events • Kajal Vishwakarma • +91 94796 27275
            </p>
          </div>
        </div>
      </div>
    `,
    attachments: ticketPng
      ? [
          {
            filename: ticketFilename,
            content: ticketPng,
            contentType: "image/png",
            cid: "krishna-ticket-pass",
            contentDisposition: "inline",
          },
          {
            filename: ticketFilename,
            content: ticketPng,
            contentType: "image/png",
            contentDisposition: "attachment",
          },
        ]
      : undefined,
  });
}

export async function sendTicketDeclinedEmail(params: {
  registration: Registration;
  reason?: string;
  siteUrl?: string;
}): Promise<{ sent: boolean; reason?: string }> {
  const reg = params.registration;
  if (!reg.candidateEmail) {
    return { sent: false, reason: "MISSING_RECIPIENT_EMAIL" };
  }

  const baseUrl = formatBaseUrl(params.siteUrl);
  const safeName = escapeHtml(reg.candidateName || "Guest");
  const safeEvent = escapeHtml(reg.eventTitle || "Krishna Events Gathering");
  const safeReason = escapeHtml(
    params.reason ||
      reg.rejectionReason ||
      "Payment reference could not be verified."
  );

  return sendMailSafely({
    from: getFromAddress(),
    to: reg.candidateEmail,
    subject: `Booking Update: ${reg.eventTitle} (${reg.id})`,
    html: `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; background: #FFFDF9; padding: 28px 16px; color: #1C1917;">
        <div style="max-width: 580px; margin: 0 auto; background: #F8EFEA; border: 1px solid #EADCD4; border-radius: 24px; overflow: hidden;">
          <div style="background: #991B1B; padding: 26px 24px; color: #FFFDF9;">
            <p style="margin: 0; font-size: 11px; letter-spacing: 1.4px; text-transform: uppercase;">BOOKING UPDATE</p>
            <h1 style="margin: 8px 0 4px; font-size: 22px; font-family: Georgia, serif;">${safeEvent}</h1>
            <p style="margin: 0; font-size: 13px; color: #FEE2E2;">Pass Number: <strong>${escapeHtml(reg.id)}</strong></p>
          </div>
          <div style="padding: 24px; background: #FFFDF9;">
            <p style="margin: 0 0 12px; font-size: 15px; line-height: 1.6;">
              Hi <strong>${safeName}</strong>, unfortunately your booking could not be approved at this time.
            </p>
            <div style="background: #FEF2F2; border: 1px solid #FECACA; border-radius: 14px; padding: 14px; margin: 16px 0; font-size: 13px; color: #7F1D1D;">
              <strong>Reason:</strong> ${safeReason}
            </div>
            <p style="margin: 0 0 18px; font-size: 14px; line-height: 1.6; color: #57534E;">
              If this was a mistake or you have your payment receipt ready, please contact <strong>Kajal Vishwakarma</strong> on WhatsApp/Call at <strong>+91 94796 27275</strong> and we will resolve it right away.
            </p>
            ${
              baseUrl
                ? `<div style="text-align: center;">
              <a href="${escapeHtml(`${baseUrl}/my-tickets`)}" style="display: inline-block; background: #7A1C4B; color: #FFFFFF; text-decoration: none; font-weight: 700; font-size: 14px; padding: 12px 24px; border-radius: 999px;">
                View My Passes
              </a>
            </div>`
                : ""
            }
          </div>
        </div>
      </div>
    `,
  });
}

export async function sendGuestArrivedEmail(params: {
  registration: Registration;
}): Promise<{ sent: boolean; reason?: string }> {
  const reg = params.registration;
  if (!reg.candidateEmail) {
    return { sent: false, reason: "MISSING_RECIPIENT_EMAIL" };
  }

  const safeName = escapeHtml(reg.candidateName || "Guest");
  const safeEvent = escapeHtml(reg.eventTitle || "Krishna Events Gathering");
  const arrivedAt = reg.checkedInAt
    ? formatDateTime(reg.checkedInAt)
    : formatDateTime(new Date().toISOString());

  return sendMailSafely({
    from: getFromAddress(),
    to: reg.candidateEmail,
    subject: `Welcome! Checked In for ${reg.eventTitle} (${reg.id})`,
    html: `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; background: #FFFDF9; padding: 28px 16px; color: #1C1917;">
        <div style="max-width: 580px; margin: 0 auto; background: #F8EFEA; border: 1px solid #EADCD4; border-radius: 24px; overflow: hidden;">
          <div style="background: #2E6F40; padding: 26px 24px; color: #FFFDF9;">
            <span style="display: inline-block; background: #FFFDF9; color: #2E6F40; font-size: 11px; font-weight: 700; padding: 5px 12px; border-radius: 999px;">ENTRY CONFIRMED</span>
            <h1 style="margin: 12px 0 4px; font-size: 24px; font-family: Georgia, serif;">Welcome to ${safeEvent}!</h1>
            <p style="margin: 0; font-size: 13px; color: #ECFDF5;">Pass Number: <strong>${escapeHtml(reg.id)}</strong></p>
          </div>
          <div style="padding: 24px; background: #FFFDF9;">
            <p style="margin: 0 0 14px; font-size: 15px; line-height: 1.6;">
              Hi <strong>${safeName}</strong>, your entry check-in for <strong>${reg.seats} guest(s)</strong> has been recorded at <strong>${escapeHtml(arrivedAt)}</strong>.
            </p>
            <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #57534E;">
              Enjoy the celebration, games, refreshments, and candid moments with Krishna Events!
            </p>
            <hr style="border: none; border-top: 1px solid #EADCD4; margin: 20px 0 14px;" />
            <p style="margin: 0; font-size: 12px; color: #57534E;">
              Krishna Events • Kajal Vishwakarma • +91 94796 27275
            </p>
          </div>
        </div>
      </div>
    `,
  });
}

export async function sendBulkAnnouncementEmail(params: {
  recipients: Array<{ email: string; name?: string }>;
  subject: string;
  message: string;
  siteUrl?: string;
}): Promise<{ sentCount: number; failedCount: number; reason?: string }> {
  const transporter = getTransporter();
  if (!transporter) {
    return { sentCount: 0, failedCount: params.recipients.length, reason: "SMTP_NOT_CONFIGURED" };
  }

  const baseUrl = formatBaseUrl(params.siteUrl);
  const safeSubject = params.subject.trim();
  const safeBodyHtml = escapeHtml(params.message.trim()).replace(/\r?\n/g, "<br/>");

  let sentCount = 0;
  let failedCount = 0;

  for (const r of params.recipients) {
    const email = r.email.trim();
    if (!email) {
      failedCount++;
      continue;
    }
    const safeName = escapeHtml(r.name?.trim() || "Member");
    try {
      await transporter.sendMail({
        from: getFromAddress(),
        to: email,
        subject: safeSubject,
        html: `
          <div style="font-family: 'Segoe UI', Arial, sans-serif; background: #FFFDF9; padding: 28px 16px; color: #1C1917;">
            <div style="max-width: 580px; margin: 0 auto; background: #F8EFEA; border: 1px solid #EADCD4; border-radius: 24px; overflow: hidden;">
              <div style="background: #7A1C4B; padding: 26px 24px; color: #FFFDF9;">
                <p style="margin: 0; font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase; color: #F8EFEA;">KRISHNA EVENTS • JABALPUR</p>
                <h1 style="margin: 8px 0 0; font-size: 22px; font-family: Georgia, serif;">${escapeHtml(safeSubject)}</h1>
              </div>
              <div style="padding: 24px; background: #FFFDF9;">
                <p style="margin: 0 0 12px; font-size: 15px;">Hi <strong>${safeName}</strong>,</p>
                <div style="font-size: 14px; line-height: 1.65; color: #1C1917;">${safeBodyHtml}</div>
                ${
                  baseUrl
                    ? `<div style="margin-top: 22px;">
                  <a href="${escapeHtml(baseUrl)}" style="display: inline-block; background: #7A1C4B; color: #FFFFFF; text-decoration: none; font-weight: 700; font-size: 14px; padding: 11px 24px; border-radius: 999px;">
                    Visit Krishna Events
                  </a>
                </div>`
                    : ""
                }
                <hr style="border: none; border-top: 1px solid #EADCD4; margin: 22px 0 14px;" />
                <p style="margin: 0; font-size: 12px; color: #57534E;">
                  Krishna Events • Kajal Vishwakarma • +91 94796 27275
                </p>
              </div>
            </div>
          </div>
        `,
      });
      sentCount++;
    } catch {
      failedCount++;
    }
  }

  return { sentCount, failedCount };
}
