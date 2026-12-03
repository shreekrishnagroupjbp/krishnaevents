import { getFirebaseAdmin } from "@/lib/firebase/admin";
import type { Registration } from "@/types";

type FirestoreRestField = {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  arrayValue?: { values?: Array<{ stringValue?: string }> };
};

export function fromFirestoreRestFields(
  id: string,
  fields: Record<string, FirestoreRestField>
): Registration {
  const guestNames =
    fields.guestNames?.arrayValue?.values
      ?.map((v) => v.stringValue || "")
      .filter(Boolean) || [];

  return {
    id,
    eventId: fields.eventId?.stringValue || "",
    eventTitle: fields.eventTitle?.stringValue || "Krishna Events",
    eventDate: fields.eventDate?.stringValue || "",
    eventTime: fields.eventTime?.stringValue || "",
    eventVenue: fields.eventVenue?.stringValue || "",
    eventCoverUrl: fields.eventCoverUrl?.stringValue || "",
    eventCategory: (fields.eventCategory?.stringValue || "Kitty Party") as Registration["eventCategory"],
    userId: fields.userId?.stringValue || "",
    candidateReferenceKey: fields.candidateReferenceKey?.stringValue || "",
    candidateRefPath: fields.candidateRefPath?.stringValue || "",
    candidateName: fields.candidateName?.stringValue || "Guest",
    candidateEmail: fields.candidateEmail?.stringValue || "",
    candidatePhone: fields.candidatePhone?.stringValue || "",
    seats: Number(fields.seats?.integerValue || fields.seats?.doubleValue || 1),
    guestNames,
    specialRequests: fields.specialRequests?.stringValue || "",
    amountPaid: Number(fields.amountPaid?.integerValue || fields.amountPaid?.doubleValue || 0),
    paymentMethod: (fields.paymentMethod?.stringValue || "free") as Registration["paymentMethod"],
    transactionId: fields.transactionId?.stringValue || "",
    status: (fields.status?.stringValue || "pending_approval") as Registration["status"],
    rejectionReason: fields.rejectionReason?.stringValue || null,
    attendanceStatus: (fields.attendanceStatus?.stringValue || "pending") as Registration["attendanceStatus"],
    checkedInAt: fields.checkedInAt?.stringValue || undefined,
    checkedInBy: fields.checkedInBy?.stringValue || undefined,
    createdAt: fields.createdAt?.stringValue || "",
    updatedAt: fields.updatedAt?.stringValue || "",
  };
}

/**
 * Loads a registration document using Firebase Admin SDK when configured,
 * falling back to the Firestore REST API (optionally authenticating with the
 * caller's Firebase ID token) when Admin credentials are not present.
 */
export async function loadRegistrationForServer(
  registrationId: string,
  bearerToken?: string
): Promise<Registration | null> {
  try {
    const admin = await getFirebaseAdmin();
    if (admin) {
      const snap = await admin.db.collection("registrations").doc(registrationId).get();
      if (!snap.exists) return null;
      return { ...(snap.data() as Registration), id: snap.id };
    }
  } catch (err) {
    console.warn("loadRegistrationForServer admin failed, falling back to REST:", err);
  }

  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) return null;

  const headers: Record<string, string> = {};
  if (bearerToken) {
    headers.Authorization = `Bearer ${bearerToken}`;
  }

  const res = await fetch(
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      projectId
    )}/databases/(default)/documents/registrations/${encodeURIComponent(registrationId)}`,
    { headers }
  );
  if (!res.ok) return null;

  const json = (await res.json()) as {
    fields?: Record<string, FirestoreRestField>;
  };
  if (!json.fields) return null;
  return fromFirestoreRestFields(registrationId, json.fields);
}

/**
 * Extracts a Firebase ID token from the Authorization Bearer header if present.
 */
export function extractBearerToken(authHeader: string | null): string | undefined {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return undefined;
  const token = authHeader.slice(7).trim();
  return token || undefined;
}

/**
 * Merges a partial registration payload (sent by client/mobile) into a fallback
 * Registration object when server-side Firestore read is unavailable.
 */
export function buildPartialRegistrationFallback(
  registrationId: string,
  partial: Partial<Registration>,
  defaults?: {
    status?: Registration["status"];
    attendanceStatus?: Registration["attendanceStatus"];
    paymentMethod?: Registration["paymentMethod"];
    rejectionReason?: string | null;
    checkedInAt?: string;
  }
): Registration {
  return {
    id: registrationId,
    eventId: partial.eventId || "",
    eventTitle: partial.eventTitle || "Krishna Events",
    eventDate: partial.eventDate || "",
    eventTime: partial.eventTime || "",
    eventVenue: partial.eventVenue || "",
    eventCoverUrl: partial.eventCoverUrl || "",
    eventCategory: partial.eventCategory || "Kitty Party",
    userId: partial.userId || "",
    candidateReferenceKey: partial.candidateReferenceKey || "",
    candidateRefPath: partial.candidateRefPath || "",
    candidateName: partial.candidateName || "Guest",
    candidateEmail: partial.candidateEmail || "",
    candidatePhone: partial.candidatePhone || "",
    seats: Number(partial.seats || 1),
    guestNames: partial.guestNames || [],
    specialRequests: partial.specialRequests || "",
    amountPaid: Number(partial.amountPaid || 0),
    paymentMethod: partial.paymentMethod || defaults?.paymentMethod || "upi_qr",
    transactionId: partial.transactionId || "",
    status: partial.status || defaults?.status || "pending_approval",
    rejectionReason: defaults?.rejectionReason ?? partial.rejectionReason ?? null,
    attendanceStatus: partial.attendanceStatus || defaults?.attendanceStatus || "pending",
    checkedInAt: defaults?.checkedInAt ?? partial.checkedInAt,
    createdAt: partial.createdAt || "",
    updatedAt: partial.updatedAt || "",
  };
}
