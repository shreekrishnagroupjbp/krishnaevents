import { NextRequest } from "next/server";
import { getFirebaseAdmin } from "@/lib/firebase/admin";

export interface VerifiedCaller {
  authorized: boolean;
  isAdmin: boolean;
  uid?: string;
  email?: string;
  idToken?: string;
}

function getAdminEmails(): string[] {
  return (process.env.NEXT_PUBLIC_ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

async function verifyTokenViaFirebaseRest(token: string): Promise<VerifiedCaller> {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!apiKey) {
    return { authorized: false, isAdmin: false };
  }

  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: token }),
      }
    );
    if (!res.ok) return { authorized: false, isAdmin: false };
    const data = (await res.json()) as {
      users?: Array<{ localId?: string; email?: string }>;
    };
    const user = data.users?.[0];
    if (!user?.localId) return { authorized: false, isAdmin: false };

    const email = user.email || "";
    let isAdmin = Boolean(email && getAdminEmails().includes(email.toLowerCase()));

    if (!isAdmin && projectId) {
      try {
        const docRes = await fetch(
          `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
            projectId
          )}/databases/(default)/documents/users/${encodeURIComponent(user.localId)}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (docRes.ok) {
          const docJson = (await docRes.json()) as {
            fields?: {
              isAdmin?: { booleanValue?: boolean };
              role?: { stringValue?: string };
            };
          };
          isAdmin =
            docJson.fields?.isAdmin?.booleanValue === true ||
            docJson.fields?.role?.stringValue === "admin";
        }
      } catch {
        // ignore Firestore REST lookup error
      }
    }

    return { authorized: true, isAdmin, uid: user.localId, email, idToken: token };
  } catch {
    return { authorized: false, isAdmin: false };
  }
}

/**
 * Verifies callers from either:
 * 1) `x-admin-secret: <ADMIN_API_SECRET>`
 * 2) Firebase ID Token via `Authorization: Bearer <idToken>`
 */
export async function verifyCaller(req: NextRequest): Promise<VerifiedCaller> {
  const adminSecret = process.env.ADMIN_API_SECRET;
  const headerSecret = req.headers.get("x-admin-secret");

  if (adminSecret && headerSecret && headerSecret === adminSecret) {
    return { authorized: true, isAdmin: true, uid: "flutter-admin", email: "admin-api" };
  }

  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (!token) return { authorized: false, isAdmin: false };

    const admin = await getFirebaseAdmin();
    if (admin) {
      try {
        const decoded = await admin.auth.verifyIdToken(token);
        let isUserDocAdmin = false;
        try {
          const userSnap = await admin.db.collection("users").doc(decoded.uid).get();
          const userData = userSnap.data() as { isAdmin?: boolean; role?: string } | undefined;
          isUserDocAdmin = userData?.isAdmin === true || userData?.role === "admin";
        } catch {
          // ignore lookup failure
        }
        const isAdmin =
          isUserDocAdmin ||
          Boolean(decoded.email && getAdminEmails().includes(decoded.email.toLowerCase()));
        return {
          authorized: true,
          isAdmin,
          uid: decoded.uid,
          email: decoded.email,
          idToken: token,
        };
      } catch {
        return { authorized: false, isAdmin: false };
      }
    }

    return verifyTokenViaFirebaseRest(token);
  }

  return { authorized: false, isAdmin: false };
}

export const API_CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, x-admin-secret",
};
