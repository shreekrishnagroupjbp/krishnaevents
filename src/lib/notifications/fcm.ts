import { getFirebaseAdmin } from "@/lib/firebase/admin";

const ADMIN_ALERT_CHANNEL_ID = "krishna_events_admin_alerts";

export async function sendAdminFcmNotification(params: {
  title: string;
  body: string;
  data?: Record<string, string>;
}): Promise<{ sent: boolean; successCount?: number; reason?: string }> {
  const admin = await getFirebaseAdmin();
  if (!admin) {
    return { sent: false, reason: "FIREBASE_ADMIN_NOT_CONFIGURED" };
  }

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
    try {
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
    } catch (err) {
      return {
        sent: false,
        reason: err instanceof Error ? err.message : "FCM_TOPIC_SEND_FAILED",
      };
    }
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
}
