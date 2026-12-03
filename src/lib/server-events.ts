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
 * Recursively converts Firestore Admin SDK objects (Timestamp, DocumentReference,
 * GeoPoint, Date) into plain JSON-serializable values safe for RSC -> Client props.
 */
export function serializeFirestoreValue(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return value;
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (Array.isArray(value)) {
    return value.map((item) => serializeFirestoreValue(item));
  }
  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    if (typeof obj.toDate === "function") {
      try {
        return (obj.toDate as () => Date)().toISOString();
      } catch {
        return null;
      }
    }
    if (typeof obj.path === "string" && "firestore" in obj) {
      return obj.path;
    }
    if (
      typeof obj._seconds === "number" &&
      typeof obj._nanoseconds === "number"
    ) {
      return new Date(obj._seconds * 1000).toISOString();
    }
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj)) {
      if (v !== undefined) {
        out[k] = serializeFirestoreValue(v);
      }
    }
    return out;
  }
  return String(value);
}

function toPlainDoc<T>(id: string, data: unknown): T {
  const sanitized = serializeFirestoreValue(data);
  const record =
    sanitized && typeof sanitized === "object" && !Array.isArray(sanitized)
      ? (sanitized as Record<string, unknown>)
      : {};
  return { ...record, id } as T;
}

type FirestoreRestValue = {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  timestampValue?: string;
  nullValue?: null;
  arrayValue?: { values?: FirestoreRestValue[] };
  mapValue?: { fields?: Record<string, FirestoreRestValue> };
};

function parseFirestoreRestValue(val?: FirestoreRestValue): unknown {
  if (!val) return undefined;
  if ("stringValue" in val) return val.stringValue ?? "";
  if ("booleanValue" in val) return Boolean(val.booleanValue);
  if ("integerValue" in val) return Number(val.integerValue ?? 0);
  if ("doubleValue" in val) return Number(val.doubleValue ?? 0);
  if ("timestampValue" in val) return val.timestampValue ?? "";
  if ("nullValue" in val) return null;
  if (val.arrayValue) {
    return (val.arrayValue.values || []).map((item) => parseFirestoreRestValue(item));
  }
  if (val.mapValue) {
    const obj: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val.mapValue.fields || {})) {
      obj[k] = parseFirestoreRestValue(v);
    }
    return obj;
  }
  return undefined;
}

function fromFirestoreRestDoc(
  docName: string,
  fields?: Record<string, FirestoreRestValue>
): EventItem | null {
  if (!fields) return null;
  const id = docName.split("/").pop() || "";
  const raw: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(fields)) {
    const parsed = parseFirestoreRestValue(v);
    if (parsed !== undefined) raw[k] = parsed;
  }
  return {
    highlights: [],
    images: [],
    capacity: 0,
    bookedSeats: 0,
    price: 0,
    requiresApproval: false,
    isDaytimeOutdoor: false,
    description: "",
    ...(raw as Partial<EventItem>),
    id,
  } as EventItem;
}

async function findEventViaRest(slugOrId: string): Promise<EventItem | null> {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  if (!projectId) return null;

  const base = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/(default)/documents`;

  try {
    const byIdRes = await fetch(`${base}/events/${encodeURIComponent(slugOrId)}`, {
      next: { revalidate: 30 },
    });
    if (byIdRes.ok) {
      const json = (await byIdRes.json()) as {
        name?: string;
        fields?: Record<string, FirestoreRestValue>;
      };
      const parsed = fromFirestoreRestDoc(json.name || slugOrId, json.fields);
      if (parsed) return parsed;
    }

    const queryRes = await fetch(`${base}:runQuery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: "events" }],
          where: {
            fieldFilter: {
              field: { fieldPath: "slug" },
              op: "EQUAL",
              value: { stringValue: slugOrId },
            },
          },
          limit: 1,
        },
      }),
      next: { revalidate: 30 },
    });
    if (queryRes.ok) {
      const rows = (await queryRes.json()) as Array<{
        document?: { name?: string; fields?: Record<string, FirestoreRestValue> };
      }>;
      const doc = rows.find((r) => r.document?.fields)?.document;
      if (doc) {
        return fromFirestoreRestDoc(doc.name || slugOrId, doc.fields);
      }
    }
  } catch {
    return null;
  }

  return null;
}

export async function listCollectionViaRest<T extends { id: string }>(
  collectionName: string,
  pageSize = 60
): Promise<T[]> {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  if (!projectId) return [];

  try {
    const res = await fetch(
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        projectId
      )}/databases/(default)/documents/${encodeURIComponent(
        collectionName
      )}?pageSize=${pageSize}`,
      { next: { revalidate: 30 } }
    );
    if (!res.ok) return [];
    const json = (await res.json()) as {
      documents?: Array<{
        name?: string;
        fields?: Record<string, FirestoreRestValue>;
      }>;
    };
    const docs = json.documents || [];
    return docs
      .map((doc) => {
        if (!doc.fields) return null;
        const id = (doc.name || "").split("/").pop() || "";
        const raw: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(doc.fields)) {
          const parsed = parseFirestoreRestValue(v);
          if (parsed !== undefined) raw[k] = parsed;
        }
        return { ...raw, id } as T;
      })
      .filter((item): item is T => item !== null);
  } catch {
    return [];
  }
}

/**
 * Loads a single event by Firestore document ID or slug on the server.
 * Never throws: falls back to Firestore REST API and returns null cleanly
 * so the client component can still resolve the event if needed.
 */
export async function findServerEvent(slugOrId: string): Promise<EventItem | null> {
  let decoded = slugOrId;
  try {
    decoded = decodeURIComponent(slugOrId);
  } catch {
    decoded = slugOrId;
  }

  try {
    const admin = await getFirebaseAdmin();
    if (admin) {
      const byId = await admin.db.collection("events").doc(decoded).get();
      if (byId.exists) {
        return toPlainDoc<EventItem>(byId.id, byId.data());
      }
      const bySlug = await admin.db
        .collection("events")
        .where("slug", "==", decoded)
        .limit(1)
        .get();
      if (!bySlug.empty) {
        const doc = bySlug.docs[0];
        return toPlainDoc<EventItem>(doc.id, doc.data());
      }
    }
  } catch (err) {
    console.error("findServerEvent admin lookup failed:", err);
  }

  return findEventViaRest(decoded);
}

/**
 * Fetches live events, media items, and app_config/settings on the server.
 * Uses Firebase Admin SDK when configured, with a safe fallback to Firestore REST
 * and Firebase client SDK so serverless routes never crash.
 */
export async function getPublicSiteKnowledge(): Promise<PublicSiteKnowledge> {
  try {
    const admin = await getFirebaseAdmin();

    if (admin) {
      const [eventsResult, mediaResult, settingsResult] = await Promise.allSettled([
        admin.db.collection("events").orderBy("date", "asc").get(),
        admin.db.collection("media").orderBy("createdAt", "desc").limit(60).get(),
        admin.db.collection("app_config").doc("settings").get(),
      ]);

      let events: EventItem[] = [];
      if (eventsResult.status === "fulfilled") {
        events = eventsResult.value.docs.map((d) => toPlainDoc<EventItem>(d.id, d.data()));
      } else {
        try {
          const snap = await admin.db.collection("events").get();
          events = snap.docs
            .map((d) => toPlainDoc<EventItem>(d.id, d.data()))
            .sort((a, b) => (a.date || "").localeCompare(b.date || ""));
        } catch {
          events = [];
        }
      }

      let media: MediaItem[] = [];
      if (mediaResult.status === "fulfilled") {
        media = mediaResult.value.docs.map((d) => toPlainDoc<MediaItem>(d.id, d.data()));
      } else {
        try {
          const snap = await admin.db.collection("media").limit(60).get();
          media = snap.docs.map((d) => toPlainDoc<MediaItem>(d.id, d.data()));
        } catch {
          media = [];
        }
      }

      const settings: GlobalAppSettings =
        settingsResult.status === "fulfilled" && settingsResult.value.exists
          ? ((serializeFirestoreValue(settingsResult.value.data()) as GlobalAppSettings) || {})
          : {};

      return { events, media, settings };
    }
  } catch (err) {
    console.error("getPublicSiteKnowledge admin lookup failed:", err);
  }

  const [restEvents, restMedia] = await Promise.all([
    listCollectionViaRest<EventItem>("events", 100),
    listCollectionViaRest<MediaItem>("media", 60),
  ]);

  if (restEvents.length > 0 || restMedia.length > 0) {
    restEvents.sort((a, b) => (a.date || "").localeCompare(b.date || ""));
    restMedia.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
    return { events: restEvents, media: restMedia, settings: {} };
  }

  // Final fallback to client SDK
  const [events, media] = await Promise.all([
    listClientEvents().catch(() => []),
    listClientMedia().catch(() => []),
  ]);

  return { events, media, settings: {} };
}
