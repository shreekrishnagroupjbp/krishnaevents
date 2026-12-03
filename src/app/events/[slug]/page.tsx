import type { Metadata } from "next";
import { findServerEvent } from "@/lib/server-events";
import { EventDetailClient } from "@/components/events/EventDetailClient";

export const dynamic = "force-dynamic";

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
  const summary = (event.subtitle || event.description || "").slice(0, 140);
  const location = [event.venueName, event.city].filter(Boolean).join(", ");
  return {
    title: event.title || "Event Details",
    description: location ? `${summary} — ${location}` : summary,
    openGraph: {
      title: `${event.title || "Event Details"} | Krishna Events`,
      description: [event.date, event.time, event.venueName].filter(Boolean).join(" • "),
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
