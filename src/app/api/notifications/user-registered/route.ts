import { NextRequest, NextResponse } from "next/server";
import { API_CORS_HEADERS } from "@/lib/api-auth";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import { sendWelcomeEmail } from "@/lib/notifications/email";
import { sendAdminFcmNotification } from "@/lib/notifications/fcm";

export const runtime = "nodejs";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: API_CORS_HEADERS });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      uid?: string;
      email?: string;
      displayName?: string;
      siteUrl?: string;
      isNewUser?: boolean;
    };

    const uid = body.uid?.trim();
    const email = body.email?.trim() || "";
    const displayName = body.displayName?.trim() || "Member";

    if (!uid) {
      return NextResponse.json(
        { error: "uid is required." },
        { status: 400, headers: API_CORS_HEADERS }
      );
    }

    let shouldSendWelcomeEmail = body.isNewUser === true;
    const admin = await getFirebaseAdmin();
    if (admin) {
      try {
        const userRef = admin.db.collection("users").doc(uid);
        const snap = await userRef.get();
        const data = snap.exists ? snap.data() : undefined;
        const lastLoginFcmAt =
          typeof data?.lastLoginFcmAt === "string"
            ? Date.parse(data.lastLoginFcmAt)
            : 0;
        if (lastLoginFcmAt && Date.now() - lastLoginFcmAt < 15000) {
          return NextResponse.json(
            { success: true, skippedDuplicate: true },
            { status: 200, headers: API_CORS_HEADERS }
          );
        }

        const alreadySentWelcome = data?.welcomeNotificationSent === true;
        const nowIso = new Date().toISOString();
        if (!alreadySentWelcome) {
          shouldSendWelcomeEmail = true;
          await userRef.set(
            {
              welcomeNotificationSent: true,
              welcomeNotificationSentAt: nowIso,
              lastLoginAt: nowIso,
              lastLoginFcmAt: nowIso,
            },
            { merge: true }
          );
        } else {
          shouldSendWelcomeEmail = false;
          await userRef.set(
            {
              lastLoginAt: nowIso,
              lastLoginFcmAt: nowIso,
            },
            { merge: true }
          );
        }
      } catch (err) {
        console.warn("user-registered Firestore Admin lookup failed:", err);
      }
    }

    const siteUrl = body.siteUrl?.trim() || req.nextUrl.origin;

    const emailPromise = shouldSendWelcomeEmail
      ? sendWelcomeEmail({ email, displayName, siteUrl }).catch((err) => ({
          sent: false,
          reason: err instanceof Error ? err.message : "EMAIL_FAILED",
        }))
      : Promise.resolve({ sent: false, reason: "EXISTING_USER_LOGIN" });

    // Always notify Admin via FCM whenever any user registers or logs in
    const fcmPromise = sendAdminFcmNotification({
      title: shouldSendWelcomeEmail ? "New User Registered" : "User Logged In",
      body: `${displayName}${email ? ` (${email})` : ""} ${
        shouldSendWelcomeEmail ? "joined" : "logged into"
      } Krishna Events`,
      data: {
        type: shouldSendWelcomeEmail ? "user_registered" : "user_login",
        uid,
        email,
      },
    }).catch((err) => ({
      sent: false,
      reason: err instanceof Error ? err.message : "FCM_FAILED",
    }));

    const [emailResult, fcmResult] = await Promise.all([emailPromise, fcmPromise]);

    return NextResponse.json(
      { success: true, isNewUser: shouldSendWelcomeEmail, email: emailResult, fcm: fcmResult },
      { status: 200, headers: API_CORS_HEADERS }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to process notification" },
      { status: 500, headers: API_CORS_HEADERS }
    );
  }
}
