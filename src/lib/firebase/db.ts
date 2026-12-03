import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { getFirebaseClient } from "./client";
import type { EventItem, MediaItem, Registration, UserProfile } from "@/types";

export function generateRegistrationId(): string {
  const year = new Date().getFullYear();
  const code = Math.floor(100000 + Math.random() * 900000);
  return `SKE-${year}-${code}`;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

// ============================================================================
// USER PROFILES
// ============================================================================

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const { db } = getFirebaseClient();
  if (!db) return null;

  const snap = await getDoc(doc(db, "users", uid));
  if (!snap.exists()) return null;
  return snap.data() as UserProfile;
}

export async function upsertUserProfile(
  uid: string,
  partial: Partial<UserProfile>
): Promise<UserProfile> {
  const { db } = getFirebaseClient();
  if (!db) throw new Error("Unable to reach account service right now.");

  const now = new Date().toISOString();
  const ref = doc(db, "users", uid);
  const snap = await getDoc(ref);
  const existing = snap.exists() ? (snap.data() as UserProfile) : null;

  const next: UserProfile = {
    uid,
    email: partial.email ?? existing?.email ?? "",
    displayName: partial.displayName ?? existing?.displayName ?? "Guest Member",
    photoURL: partial.photoURL ?? existing?.photoURL ?? "",
    phone: partial.phone ?? existing?.phone ?? "",
    whatsappNumber: partial.whatsappNumber ?? existing?.whatsappNumber ?? "",
    city: partial.city ?? existing?.city ?? "",
    bioOrGroup: partial.bioOrGroup ?? existing?.bioOrGroup ?? "",
    dietaryPreference: partial.dietaryPreference ?? existing?.dietaryPreference ?? "Pure Veg",
    emergencyContact: partial.emergencyContact ?? existing?.emergencyContact ?? "",
    profileCompleted: partial.profileCompleted ?? existing?.profileCompleted ?? false,
    isAdmin: partial.isAdmin ?? existing?.isAdmin ?? false,
    role: partial.role ?? existing?.role ?? "member",
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  await setDoc(ref, next, { merge: true });
  return next;
}

// ============================================================================
// EVENTS (Live Cloud Data Only)
// ============================================================================

export async function listEvents(): Promise<EventItem[]> {
  const { db } = getFirebaseClient();
  if (!db) return [];

  try {
    const q = query(collection(db, "events"), orderBy("date", "asc"));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as EventItem), id: d.id }));
  } catch {
    const snap = await getDocs(collection(db, "events"));
    const items = snap.docs.map((d) => ({ ...(d.data() as EventItem), id: d.id }));
    return items.sort((a, b) => (a.date || "").localeCompare(b.date || ""));
  }
}

export async function getEventByIdOrSlug(idOrSlug: string): Promise<EventItem | null> {
  const { db } = getFirebaseClient();
  if (!db) return null;

  const byId = await getDoc(doc(db, "events", idOrSlug));
  if (byId.exists()) {
    return { ...(byId.data() as EventItem), id: byId.id };
  }

  const bySlugQ = query(collection(db, "events"), where("slug", "==", idOrSlug));
  const bySlugSnap = await getDocs(bySlugQ);
  if (!bySlugSnap.empty) {
    const first = bySlugSnap.docs[0];
    return { ...(first.data() as EventItem), id: first.id };
  }

  return null;
}

// ============================================================================
// REGISTRATIONS (Normalized with candidateReferenceKey -> users/{uid})
// ============================================================================

export interface CreateRegistrationInput {
  event: EventItem;
  user: UserProfile;
  seats: number;
  guestNames: string[];
  specialRequests: string;
  transactionId?: string;
  paymentScreenshotUrl?: string;
}

export async function createRegistration(
  input: CreateRegistrationInput
): Promise<Registration> {
  const { db } = getFirebaseClient();
  if (!db) throw new Error("Booking service is currently unavailable.");

  const now = new Date().toISOString();
  const regId = generateRegistrationId();
  const isPaid = input.event.price > 0;
  const totalAmount = input.event.price * input.seats;
  const autoApproved = !isPaid && !input.event.requiresApproval;

  const registration: Registration = {
    id: regId,
    eventId: input.event.id,
    eventTitle: input.event.title,
    eventDate: input.event.date,
    eventTime: input.event.time,
    eventVenue: `${input.event.venueName}, ${input.event.city}`,
    eventCoverUrl: input.event.coverImageUrl,
    eventCategory: input.event.category,
    userId: input.user.uid,
    candidateReferenceKey: input.user.uid,
    candidateRefPath: `users/${input.user.uid}`,
    candidateName: input.user.displayName,
    candidateEmail: input.user.email,
    candidatePhone: input.user.phone,
    seats: input.seats,
    guestNames: input.guestNames,
    specialRequests: input.specialRequests,
    amountPaid: totalAmount,
    paymentMethod: isPaid ? "upi_qr" : "free",
    transactionId: input.transactionId?.trim() || "",
    paymentScreenshotUrl: input.paymentScreenshotUrl || "",
    status: autoApproved ? "approved" : "pending_approval",
    approvedAt: autoApproved ? now : null,
    approvedBy: autoApproved ? "auto-free-pass" : null,
    rejectionReason: null,
    attendanceStatus: "pending",
    checkedInAt: null,
    checkedInBy: null,
    createdAt: now,
    updatedAt: now,
  };

  const candidateRef = doc(db, "users", input.user.uid);
  await setDoc(doc(db, "registrations", regId), {
    ...registration,
    candidateRef,
  });

  await updateDoc(doc(db, "events", input.event.id), {
    bookedSeats: increment(input.seats),
  });

  return registration;
}

export async function listUserRegistrations(uid: string): Promise<Registration[]> {
  const { db } = getFirebaseClient();
  if (!db) return [];

  const q = query(
    collection(db, "registrations"),
    where("candidateReferenceKey", "==", uid)
  );
  const snap = await getDocs(q);
  const items = snap.docs.map((d) => {
    const data = d.data() as Registration & { candidateRef?: unknown };
    return { ...data, id: d.id, candidateRef: undefined };
  });
  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

// ============================================================================
// MEDIA GALLERY (Live Cloud Data Only)
// ============================================================================

export async function listMediaItems(): Promise<MediaItem[]> {
  const { db } = getFirebaseClient();
  if (!db) return [];

  try {
    const q = query(collection(db, "media"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as MediaItem), id: d.id }));
  } catch {
    const snap = await getDocs(collection(db, "media"));
    const items = snap.docs.map((d) => ({ ...(d.data() as MediaItem), id: d.id }));
    return items.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  }
}

export interface GlobalAppSettings {
  defaultUpiId?: string;
  defaultUpiName?: string;
  supportPhone?: string;
  overrideEventUpi?: boolean;
}

export async function getGlobalAppSettings(): Promise<GlobalAppSettings> {
  const { db } = getFirebaseClient();
  if (!db) return {};
  try {
    const snap = await getDoc(doc(db, "app_config", "settings"));
    if (!snap.exists()) return {};
    return (snap.data() as GlobalAppSettings) || {};
  } catch {
    return {};
  }
}

export async function syncSiteOrigin(origin: string): Promise<void> {
  const { db } = getFirebaseClient();
  if (!db || !origin) return;
  try {
    const cleanOrigin = origin.replace(/\/+$/, "");
    const ref = doc(db, "app_config", "site");
    const snap = await getDoc(ref);
    const existing = snap.exists() ? (snap.data()?.siteUrl as string | undefined) : undefined;
    // Prefer HTTPS deployed origin over localhost; only set localhost if nothing is stored yet
    if (existing && existing.startsWith("https://") && !cleanOrigin.startsWith("https://")) {
      return;
    }
    if (existing === cleanOrigin) return;
    await setDoc(
      ref,
      { siteUrl: cleanOrigin, updatedAt: new Date().toISOString() },
      { merge: true }
    );
  } catch {
    // ignore if rules restrict unauthenticated writes
  }
}
