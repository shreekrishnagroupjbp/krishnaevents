import { NextRequest, NextResponse } from "next/server";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import { API_CORS_HEADERS, verifyCaller } from "@/lib/api-auth";
import { sendGuestArrivedEmail } from "@/lib/notifications/email";
import type { Registration } from "@/types";

export const runtime = "nodejs";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: API_CORS_HEADERS });
}

/**
 * POST /api/registrations/checkin
 * Called by the Flutter Admin Mobile App when scanning a ticket's Code-128 barcode at the event entry gate.
 *
 * Body: { "registrationId": "SKE-2026-8412", "adminUid": "flutter-gate-1" }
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

    const body = (await req.json()) as {
      registrationId?: string;
      adminUid?: string;
    };

    const registrationId = body.registrationId?.trim();
    if (!registrationId) {
      return NextResponse.json(
        { error: "registrationId is required." },
        { status: 400, headers: API_CORS_HEADERS }
      );
    }

    const admin = await getFirebaseAdmin();
    if (!admin) {
      return NextResponse.json(
        {
          error:
            "Firebase Admin SDK is not configured on the server. Use the web /admin console in demo mode or set FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY.",
          code: "ADMIN_NOT_CONFIGURED",
        },
        { status: 503, headers: API_CORS_HEADERS }
      );
    }

    const docRef = admin.db.collection("registrations").doc(registrationId);
    const snap = await docRef.get();

    if (!snap.exists) {
      return NextResponse.json(
        { error: `No registration found for ID ${registrationId}` },
        { status: 404, headers: API_CORS_HEADERS }
      );
    }

    const data = snap.data() as Registration;

    if (data.status !== "approved") {
      return NextResponse.json(
        {
          error: `Registration is currently '${data.status}'. Only approved tickets can check in.`,
          status: data.status,
        },
        { status: 409, headers: API_CORS_HEADERS }
      );
    }

    if (data.attendanceStatus === "checked_in") {
      return NextResponse.json(
        {
          alreadyCheckedIn: true,
          registrationId,
          candidateName: data.candidateName,
          seats: data.seats,
          eventTitle: data.eventTitle,
          checkedInAt: data.checkedInAt,
        },
        { status: 200, headers: API_CORS_HEADERS }
      );
    }

    const now = new Date().toISOString();
    await docRef.update({
      attendanceStatus: "checked_in",
      checkedInAt: now,
      checkedInBy: body.adminUid || caller.email || caller.uid || "flutter-scanner",
      updatedAt: now,
    });

    await sendGuestArrivedEmail({
      registration: { ...data, id: snap.id, checkedInAt: now },
    }).catch(() => {});

    return NextResponse.json(
      {
        success: true,
        alreadyCheckedIn: false,
        registrationId,
        candidateName: data.candidateName,
        seats: data.seats,
        eventTitle: data.eventTitle,
        attendanceStatus: "checked_in",
        checkedInAt: now,
      },
      { status: 200, headers: API_CORS_HEADERS }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Check-in failed" },
      { status: 500, headers: API_CORS_HEADERS }
    );
  }
}
