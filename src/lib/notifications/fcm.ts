import { createSign } from "node:crypto";
import { getFirebaseAdmin, normalizePrivateKey } from "@/lib/firebase/admin";

const ADMIN_ALERT_CHANNEL_ID = "krishna_events_admin_alerts";

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

async function getServiceAccountAccessToken(): Promise<{
  projectId: string;
  accessToken: string;
} | null> {
  const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY);

  if (!projectId || !clientEmail || !privateKey) {
    return null;
  }

  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = base64UrlEncode(
    JSON.stringify({
      iss: clientEmail,
      scope:
        "https://www.googleapis.com/auth/firebase.messaging https://www.googleapis.com/auth/datastore",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    })
  );

  const unsigned = `${header}.${payload}`;
  const signer = createSign("RSA-SHA256");
  signer.update(unsigned);
  signer.end();
  const signature = base64UrlEncode(signer.sign(privateKey));
  const assertion = `${unsigned}.${signature}`;

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }).toString(),
  });

  if (!tokenRes.ok) {
    return null;
  }

  const tokenJson = (await tokenRes.json()) as { access_token?: string };
  if (!tokenJson.access_token) return null;

  return { projectId, accessToken: tokenJson.access_token };
}

async function sendAdminFcmViaRest(params: {
  title: string;
  body: string;
  data?: Record<string, string>;
}): Promise<{ sent: boolean; successCount?: number; reason?: string }> {
  const auth = await getServiceAccountAccessToken().catch(() => null);
  if (!auth) {
    return { sent: false, reason: "FIREBASE_ADMIN_NOT_CONFIGURED" };
  }

  const tokens = new Set<string>();
  try {
    const queryRes = await fetch(
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        auth.projectId
      )}/databases/(default)/documents:runQuery`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${auth.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: "users" }],
            where: {
              fieldFilter: {
                field: { fieldPath: "isAdmin" },
                op: "EQUAL",
                value: { booleanValue: true },
              },
            },
          },
        }),
      }
    );

    if (queryRes.ok) {
      const rows = (await queryRes.json()) as Array<{
        document?: {
          fields?: {
            fcmTokens?: {
              arrayValue?: { values?: Array<{ stringValue?: string }> };
            };
          };
        };
      }>;
      for (const row of rows) {
        const vals = row.document?.fields?.fcmTokens?.arrayValue?.values || [];
        for (const v of vals) {
          const t = v.stringValue?.trim();
          if (t) tokens.add(t);
        }
      }
    }
  } catch {
    // fallback to admin_alerts topic below
  }

  const endpoint = `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(
    auth.projectId
  )}/messages:send`;

  const buildMessage = (target: { token: string } | { topic: string }) => ({
    message: {
      ...target,
      notification: {
        title: params.title,
        body: params.body,
      },
      data: params.data,
      android: {
        priority: "HIGH",
        notification: {
          channel_id: ADMIN_ALERT_CHANNEL_ID,
          sound: "default",
        },
      },
    },
  });

  if (tokens.size === 0) {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${auth.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(buildMessage({ topic: "admin_alerts" })),
    });
    if (!res.ok) {
      return { sent: false, reason: `FCM_REST_${res.status}` };
    }
    return { sent: true, successCount: 1 };
  }

  const results = await Promise.all(
    Array.from(tokens).map(async (token) => {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${auth.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(buildMessage({ token })),
      });
      return res.ok;
    })
  );

  const successCount = results.filter(Boolean).length;
  return {
    sent: successCount > 0,
    successCount,
    ...(successCount === 0 ? { reason: "FCM_REST_ALL_TOKENS_FAILED" } : {}),
  };
}

export async function sendAdminFcmNotification(params: {
  title: string;
  body: string;
  data?: Record<string, string>;
}): Promise<{ sent: boolean; successCount?: number; reason?: string }> {
  const admin = await getFirebaseAdmin();
  if (!admin) {
    return sendAdminFcmViaRest(params);
  }

  try {
    const [{ FieldValue }, { getMessaging }] = await Promise.all([
      import("firebase-admin/firestore"),
      import("firebase-admin/messaging"),
    ]);
    const messaging = getMessaging(admin.app);

    // Collect all registered FCM tokens from active admin users in Firestore
    const adminUsersSnap = await admin.db
      .collection("users")
      .where("isAdmin", "==", true)
      .get();

    const tokenOwnerMap = new Map<string, string[]>();
    for (const doc of adminUsersSnap.docs) {
      const rawTokens = doc.data()?.fcmTokens;
      if (Array.isArray(rawTokens)) {
        for (const t of rawTokens) {
          if (typeof t === "string" && t.trim()) {
            const owners = tokenOwnerMap.get(t) || [];
            owners.push(doc.id);
            tokenOwnerMap.set(t, owners);
          }
        }
      }
    }

    const uniqueTokens = Array.from(tokenOwnerMap.keys());
    if (uniqueTokens.length === 0) {
      // Fallback to admin_alerts topic if no individual tokens are saved yet
      await messaging.send({
        topic: "admin_alerts",
        notification: {
          title: params.title,
          body: params.body,
        },
        data: params.data,
        android: {
          priority: "high",
          notification: {
            channelId: ADMIN_ALERT_CHANNEL_ID,
            sound: "default",
          },
        },
      });
      return { sent: true, successCount: 1 };
    }

    const response = await messaging.sendEachForMulticast({
      tokens: uniqueTokens,
      notification: {
        title: params.title,
        body: params.body,
      },
      data: params.data,
      android: {
        priority: "high",
        notification: {
          channelId: ADMIN_ALERT_CHANNEL_ID,
          sound: "default",
        },
      },
    });

    // Clean up expired or unregistered device tokens
    const staleByUid = new Map<string, string[]>();
    response.responses.forEach((resp, idx) => {
      if (!resp.success) {
        const code = resp.error?.code;
        if (
          code === "messaging/registration-token-not-registered" ||
          code === "messaging/invalid-registration-token"
        ) {
          const badToken = uniqueTokens[idx];
          const owners = tokenOwnerMap.get(badToken) || [];
          for (const uid of owners) {
            const arr = staleByUid.get(uid) || [];
            arr.push(badToken);
            staleByUid.set(uid, arr);
          }
        }
      }
    });

    if (staleByUid.size > 0) {
      await Promise.all(
        Array.from(staleByUid.entries()).map(([uid, badTokens]) =>
          admin.db
            .collection("users")
            .doc(uid)
            .update({ fcmTokens: FieldValue.arrayRemove(...badTokens) })
            .catch(() => {})
        )
      );
    }

    return {
      sent: response.successCount > 0,
      successCount: response.successCount,
    };
  } catch (err) {
    console.warn("Admin SDK FCM failed, falling back to FCM REST:", err);
    return sendAdminFcmViaRest(params);
  }
}
