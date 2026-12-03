import { NextRequest, NextResponse } from "next/server";
import { API_CORS_HEADERS } from "@/lib/api-auth";
import { formatINR } from "@/lib/format";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import {
  extractBearerToken,
  loadRegistrationForServer,
} from "@/lib/firebase/registration-loader";
import {
  sendBookingReceivedEmail,
  sendTicketApprovedEmail,
} from "@/lib/notifications/email";
import { sendAdminFcmNotification } from "@/lib/notifications/fcm";
import type { Registration } from "@/types";

export const runtime = "nodejs";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: API_CORS_HEADERS });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      registrationId?: string;
      siteUrl?: string;
      registration?: Registration;
    };

    const registrationId = body.registrationId?.trim() || body.registration?.id?.trim();
    if (!registrationId) {
      return NextResponse.json(
        { error: "registrationId is required." },
        { status: 400, headers: API_CORS_HEADERS }
      );
    }

    let reg: Registration | null = body.registration ?? null;
    const admin = await getFirebaseAdmin();
    if (admin) {
      try {
        const regRef = admin.db.collection("registrations").doc(registrationId);
        const snap = await regRef.get();
        if (snap.exists) {
          const data = snap.data() as Registration & { bookingFcmSent?: boolean };
          if (data.bookingFcmSent === true) {
            return NextResponse.json(
              { success: true, skipped: true },
              { status: 200, headers: API_CORS_HEADERS }
            );
          }
          reg = { ...data, id: snap.id };
          await regRef.set(
            {
              bookingFcmSent: true,
              bookingFcmSentAt: new Date().toISOString(),
            },
            { merge: true }
          );
        }
      } catch (err) {
        console.warn("event-registered Firestore Admin lookup failed:", err);
      }
    }

    if (!reg) {
      reg = await loadRegistrationForServer(
        registrationId,
        extractBearerToken(req.headers.get("authorization"))
      );
    }

    if (!reg) {
      return NextResponse.json(
        { error: "Registration details not found." },
        { status: 404, headers: API_CORS_HEADERS }
      );
    }

    const siteUrl = body.siteUrl?.trim() || req.nextUrl.origin;
    const amountLabel =
      reg.amountPaid > 0
        ? `${formatINR(reg.amountPaid)} (${reg.status === "approved" ? "Approved" : "Pending Approval"})`
        : "Free Pass";

    const fcmPromise = sendAdminFcmNotification({
      title: `New Event Registration: ${reg.eventTitle}`,
      body: `${reg.candidateName} booked ${reg.seats} seat(s) • ${amountLabel}`,
      data: {
        type: "event_registration",
        registrationId: reg.id,
        eventId: reg.eventId,
        status: reg.status,
      },
    }).catch((err) => ({
      sent: false,
      reason: err instanceof Error ? err.message : "FCM_FAILED",
    }));

    // Send Ticket PNG if auto-approved, otherwise send Booking Received confirmation email
    const emailPromise =
      reg.status === "approved"
        ? sendTicketApprovedEmail({ registration: reg, siteUrl }).catch((err) => ({
            sent: false,
            reason: err instanceof Error ? err.message : "EMAIL_FAILED",
          }))
        : sendBookingReceivedEmail({ registration: reg, siteUrl }).catch((err) => ({
            sent: false,
            reason: err instanceof Error ? err.message : "EMAIL_FAILED",
          }));

    const [fcmResult, emailResult] = await Promise.all([fcmPromise, emailPromise]);

    if (admin && emailResult.sent) {
      await admin.db
        .collection("registrations")
        .doc(reg.id)
        .set(
          reg.status === "approved"
            ? { approvalEmailSentAt: new Date().toISOString() }
            : { bookingEmailSentAt: new Date().toISOString() },
          { merge: true }
        )
        .catch(() => {});
    }

    return NextResponse.json(
      { success: true, fcm: fcmResult, email: emailResult },
      { status: 200, headers: API_CORS_HEADERS }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to send booking notifications" },
      { status: 500, headers: API_CORS_HEADERS }
    );
  }
}
