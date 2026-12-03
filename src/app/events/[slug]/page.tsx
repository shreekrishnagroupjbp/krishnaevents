import type { Metadata } from "next";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import { EventDetailClient } from "@/components/events/EventDetailClient";
import type { EventItem } from "@/types";

async function findServerEvent(slugOrId: string): Promise<EventItem | null> {
  const admin = getFirebaseAdmin();
  if (!admin) return null;

  try {
    const byId = await admin.db.collection("events").doc(slugOrId).get();
    if (byId.exists) {
      return { ...(byId.data() as EventItem), id: byId.id };
    }
    const bySlug = await admin.db
      .collection("events")
      .where("slug", "==", slugOrId)
      .limit(1)
      .get();
    if (!bySlug.empty) {
      const doc = bySlug.docs[0];
      return { ...(doc.data() as EventItem), id: doc.id };
    }
  } catch {
    return null;
  }
  return null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const event = await findServerEvent(slug);
  if (!event) {
    return {
      title: "Event Details",
    };
  }
  return {
    title: event.title,
    description: `${event.subtitle || event.description.slice(0, 140)} — ${event.venueName}, ${event.city}`,
    openGraph: {
      title: `${event.title} | Krishna Events`,
      description: `${event.date} • ${event.time} • ${event.venueName}`,
      images: event.coverImageUrl ? [{ url: event.coverImageUrl }] : [],
    },
  };
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const initialEvent = await findServerEvent(slug);
  return <EventDetailClient slugOrId={slug} initialEvent={initialEvent} />;
}
