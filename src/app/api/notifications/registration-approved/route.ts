import { NextRequest, NextResponse } from "next/server";
import { API_CORS_HEADERS, verifyCaller } from "@/lib/api-auth";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import {
  buildPartialRegistrationFallback,
  extractBearerToken,
  loadRegistrationForServer,
} from "@/lib/firebase/registration-loader";
import { sendTicketApprovedEmail } from "@/lib/notifications/email";
import type { Registration } from "@/types";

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
      registrationId?: string;
      siteUrl?: string;
      registration?: Partial<Registration>;
    };

    const registrationId = body.registrationId?.trim();
    if (!registrationId) {
      return NextResponse.json(
        { error: "registrationId is required." },
        { status: 400, headers: API_CORS_HEADERS }
      );
    }

    const admin = await getFirebaseAdmin();
    let reg = await loadRegistrationForServer(
      registrationId,
      extractBearerToken(req.headers.get("authorization"))
    );
    if (!reg && body.registration) {
      reg = buildPartialRegistrationFallback(registrationId, body.registration, {
        status: "approved",
      });
    } else if (reg && body.registration) {
      reg = {
        ...buildPartialRegistrationFallback(registrationId, body.registration, {
          status: reg.status,
        }),
        ...Object.fromEntries(
          Object.entries(reg).filter(([, v]) => v !== "" && v !== undefined && v !== null)
        ),
        id: registrationId,
      } as Registration;
    }

    if (!reg) {
      return NextResponse.json(
        { error: `Registration ${registrationId} not found.` },
        { status: 404, headers: API_CORS_HEADERS }
      );
    }

    if (reg.status !== "approved") {
      return NextResponse.json(
        { error: `Registration status is '${reg.status}', not 'approved'.` },
        { status: 409, headers: API_CORS_HEADERS }
      );
    }

    const siteUrl = body.siteUrl?.trim() || req.nextUrl.origin;
    const emailResult = await sendTicketApprovedEmail({
      registration: reg,
      siteUrl,
    });

    if (admin && emailResult.sent) {
      await admin.db
        .collection("registrations")
        .doc(reg.id)
        .set({ approvalEmailSentAt: new Date().toISOString() }, { merge: true })
        .catch(() => {});
    }

    if (!emailResult.sent) {
      return NextResponse.json(
        {
          success: false,
          error:
            emailResult.reason === "SMTP_NOT_CONFIGURED"
              ? "SMTP email credentials (SMTP_USER, SMTP_PASS) are not configured on the server."
              : emailResult.reason || "Unable to send ticket email.",
        },
        { status: 503, headers: API_CORS_HEADERS }
      );
    }

    return NextResponse.json(
      { success: true, sentTo: reg.candidateEmail },
      { status: 200, headers: API_CORS_HEADERS }
    );
  } catch (err) {
    console.error("Approval email failed:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to send approval email" },
      { status: 500, headers: API_CORS_HEADERS }
    );
  }
}
