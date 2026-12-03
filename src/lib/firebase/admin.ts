import type { App } from "firebase-admin/app";
import type { Auth } from "firebase-admin/auth";
import type { Firestore } from "firebase-admin/firestore";

let adminApp: App | null = null;

export function normalizePrivateKey(raw?: string): string | undefined {
  if (!raw) return undefined;
  let key = raw.trim();
  if (
    (key.startsWith('"') && key.endsWith('"')) ||
    (key.startsWith("'") && key.endsWith("'"))
  ) {
    key = key.slice(1, -1);
  }
  return key.replace(/\\\\n/g, "\n").replace(/\\n/g, "\n").replace(/\r\n/g, "\n");
}

export function isFirebaseAdminConfigured(): boolean {
  return Boolean(
    process.env.FIREBASE_PROJECT_ID?.trim() &&
      process.env.FIREBASE_CLIENT_EMAIL?.trim() &&
      normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY)
  );
}

export interface FirebaseAdminContext {
  app: App;
  auth: Auth;
  db: Firestore;
}

export async function getFirebaseAdmin(): Promise<FirebaseAdminContext | null> {
  if (!isFirebaseAdminConfigured()) {
    return null;
  }

  try {
    const [{ cert, getApps, initializeApp }, { getAuth }, { getFirestore }] =
      await Promise.all([
        import("firebase-admin/app"),
        import("firebase-admin/auth"),
        import("firebase-admin/firestore"),
      ]);

    if (!adminApp) {
      if (getApps().length > 0) {
        adminApp = getApps()[0];
      } else {
        adminApp = initializeApp({
          credential: cert({
            projectId: process.env.FIREBASE_PROJECT_ID?.trim(),
            clientEmail: process.env.FIREBASE_CLIENT_EMAIL?.trim(),
            privateKey: normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY),
          }),
        });
      }
    }

    return {
      app: adminApp,
      auth: getAuth(adminApp),
      db: getFirestore(adminApp),
    };
  } catch (err) {
    console.error("Failed to initialize Firebase Admin SDK:", err);
    adminApp = null;
    return null;
  }
}
