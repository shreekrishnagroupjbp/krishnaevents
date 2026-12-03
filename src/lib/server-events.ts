import { getFirebaseAdmin } from "@/lib/firebase/admin";
import { listEvents as listClientEvents, listMediaItems as listClientMedia } from "@/lib/firebase/db";
import type { GlobalAppSettings } from "@/lib/firebase/db";
import type { EventItem, MediaItem } from "@/types";

export interface PublicSiteKnowledge {
  events: EventItem[];
  media: MediaItem[];
  settings: GlobalAppSettings;
}

/**
 * Fetches live events, media items, and app_config/settings on the server.
 * Uses Firebase Admin SDK when configured, with a safe fallback to the Firebase
 * client SDK so local/dev setups without admin credentials still work.
 */
export async function getPublicSiteKnowledge(): Promise<PublicSiteKnowledge> {
  const admin = getFirebaseAdmin();

  if (admin) {
    const [eventsResult, mediaResult, settingsResult] = await Promise.allSettled([
      admin.db.collection("events").orderBy("date", "asc").get(),
      admin.db.collection("media").orderBy("createdAt", "desc").limit(60).get(),
      admin.db.collection("app_config").doc("settings").get(),
    ]);

    let events: EventItem[] = [];
    if (eventsResult.status === "fulfilled") {
      events = eventsResult.value.docs.map((d) => ({
        ...(d.data() as EventItem),
        id: d.id,
      }));
    } else {
      try {
        const snap = await admin.db.collection("events").get();
        events = snap.docs
          .map((d) => ({ ...(d.data() as EventItem), id: d.id }))
          .sort((a, b) => (a.date || "").localeCompare(b.date || ""));
      } catch {
        events = [];
      }
    }

    let media: MediaItem[] = [];
    if (mediaResult.status === "fulfilled") {
      media = mediaResult.value.docs.map((d) => ({
        ...(d.data() as MediaItem),
        id: d.id,
      }));
    } else {
      try {
        const snap = await admin.db.collection("media").limit(60).get();
        media = snap.docs.map((d) => ({ ...(d.data() as MediaItem), id: d.id }));
      } catch {
        media = [];
      }
    }

    const settings: GlobalAppSettings =
      settingsResult.status === "fulfilled" && settingsResult.value.exists
        ? ((settingsResult.value.data() as GlobalAppSettings) || {})
        : {};

    return { events, media, settings };
  }

  // Fallback when Firebase Admin env vars are not set
  const [events, media] = await Promise.all([
    listClientEvents().catch(() => []),
    listClientMedia().catch(() => []),
  ]);

  return { events, media, settings: {} };
}
