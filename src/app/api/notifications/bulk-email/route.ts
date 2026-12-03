import { NextRequest, NextResponse } from "next/server";
import { API_CORS_HEADERS, verifyCaller } from "@/lib/api-auth";
import { sendBulkAnnouncementEmail } from "@/lib/notifications/email";

export const runtime = "nodejs";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: API_CORS_HEADERS });
}

export async function POST(req: NextRequest) {
  try {
    const caller = await verifyCaller(req);
    if (!caller.isAdmin) {
      return NextResponse.json(
        { error: "Unauthorized. Admin credentials required." },
        { status: 401, headers: API_CORS_HEADERS }
      );
    }

    const body = (await req.json()) as {
      recipients?: Array<{ email: string; name?: string }>;
      subject?: string;
      message?: string;
      siteUrl?: string;
    };

    const recipients = (body.recipients || []).filter((r) => Boolean(r?.email?.trim()));
    const subject = body.subject?.trim() || "";
    const message = body.message?.trim() || "";

    if (recipients.length === 0) {
      return NextResponse.json(
        { error: "At least one recipient email is required." },
        { status: 400, headers: API_CORS_HEADERS }
      );
    }
    if (!subject || !message) {
      return NextResponse.json(
        { error: "Subject and message are required." },
        { status: 400, headers: API_CORS_HEADERS }
      );
    }

    const result = await sendBulkAnnouncementEmail({
      recipients,
      subject,
      message,
      siteUrl: body.siteUrl?.trim() || req.nextUrl.origin,
    });

    if (result.reason === "SMTP_NOT_CONFIGURED") {
      return NextResponse.json(
        {
          success: false,
          error:
            "SMTP email credentials (SMTP_USER, SMTP_PASS) are not configured on the server.",
        },
        { status: 503, headers: API_CORS_HEADERS }
      );
    }

    return NextResponse.json(
      {
        success: true,
        sentCount: result.sentCount,
        failedCount: result.failedCount,
      },
      { status: 200, headers: API_CORS_HEADERS }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to send bulk email" },
      { status: 500, headers: API_CORS_HEADERS }
    );
  }
}
