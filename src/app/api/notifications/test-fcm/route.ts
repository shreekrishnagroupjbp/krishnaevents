import { NextRequest, NextResponse } from "next/server";
import { API_CORS_HEADERS, verifyCaller } from "@/lib/api-auth";
import { sendAdminFcmNotification } from "@/lib/notifications/fcm";

export const runtime = "nodejs";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: API_CORS_HEADERS });
}

export async function POST(req: NextRequest) {
  const caller = await verifyCaller(req);
  if (!caller.isAdmin) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: API_CORS_HEADERS }
    );
  }

  const result = await sendAdminFcmNotification({
    title: "Krishna Events Push Active",
    body: "Admin FCM notifications are working on this device.",
    data: { type: "fcm_test" },
  });

  if (!result.sent) {
    return NextResponse.json(
      {
        success: false,
        error:
          result.reason === "FIREBASE_ADMIN_NOT_CONFIGURED"
            ? "FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY are missing in server .env.local."
            : result.reason || "Failed to send test FCM notification.",
      },
      { status: 503, headers: API_CORS_HEADERS }
    );
  }

  return NextResponse.json(
    { success: true, sentCount: result.successCount || 1 },
    { status: 200, headers: API_CORS_HEADERS }
  );
}
