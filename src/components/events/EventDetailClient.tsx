"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Clock,
  MapPin,
  Share2,
  Sparkles,
  Sun,
  Users,
} from "lucide-react";
import { getEventByIdOrSlug } from "@/lib/firebase/db";
import { handleDriveImageError, resolveMediaImageUrl } from "@/lib/drive-url";
import { formatEventDate, formatINR } from "@/lib/format";
import { BookingForm } from "./BookingForm";
import { EventDetailShimmer } from "@/components/ui/ShimmerSkeletons";
import type { EventItem } from "@/types";

export function EventDetailClient({
  slugOrId,
  initialEvent,
}: {
  slugOrId: string;
  initialEvent: EventItem | null;
}) {
  const [event, setEvent] = useState<EventItem | null>(initialEvent);
  const [loading, setLoading] = useState(!initialEvent);
  const [activeImage, setActiveImage] = useState<string>(
    initialEvent?.coverImageUrl || ""
  );
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    let active = true;
    let decodedSlug = slugOrId;
    try {
      decodedSlug = decodeURIComponent(slugOrId);
    } catch {
      decodedSlug = slugOrId;
    }
    getEventByIdOrSlug(decodedSlug)
      .then((found) => {
        if (!active) return;
        if (found) {
          setEvent(found);
          setActiveImage((prev) => prev || found.coverImageUrl || "");
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slugOrId]);

  if (loading) {
    return <EventDetailShimmer />;
  }

  if (!event) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold text-[#1C1917]">
          Event Not Found
        </h1>
        <p className="mt-2 text-sm text-[#57534E]">
          This gathering link may have expired or moved.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#7A1C4B] px-6 py-3 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Upcoming Events
        </Link>
      </div>
    );
  }

  const galleryImages = Array.from(
    new Set(
      [event.coverImageUrl, ...(event.images || [])]
        .filter(Boolean)
        .map((url) => resolveMediaImageUrl(url))
    )
  );

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/events/${event.slug || event.id}`
      : `/events/${event.slug || event.id}`;

  const handleCopyLink = async () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const handleWhatsAppShare = () => {
    const text = `Join me at *${event.title}* by Krishna Events!\n📅 ${formatEventDate(event.date)} | ${event.time}\n📍 ${event.venueName}, ${event.city}\n🎟️ Details & Booking: ${shareUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: event.title,
          text: `${event.title} — ${formatEventDate(event.date)} at ${event.venueName}`,
          url: shareUrl,
        });
        return;
      } catch {
        // fallback to copy
      }
    }
    handleCopyLink();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb & Share Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/#events"
          className="inline-flex items-center gap-2 rounded-full border border-[#EADCD4] bg-[#F8EFEA] px-4 py-2 text-xs font-semibold text-[#1C1917] transition hover:border-[#7A1C4B] hover:text-[#7A1C4B]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All Upcoming Events
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleWhatsAppShare}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#2E6F40] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:opacity-95 cursor-pointer"
          >
            Share on WhatsApp
          </button>
          <button
            type="button"
            onClick={handleNativeShare}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#EADCD4] bg-white px-4 py-2 text-xs font-semibold text-[#1C1917] transition hover:border-[#7A1C4B] cursor-pointer"
          >
            {copiedLink ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#2E6F40]" />
                Link Copied!
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5 text-[#7A1C4B]" />
                Share Event Link
              </>
            )}
          </button>
        </div>
      </div>

      <div className="grid gap-10 lg:grid-cols-12">
        {/* Left: Images + Details */}
        <div className="lg:col-span-7 space-y-7">
          {/* Main Event Image + Thumbnails */}
          <div>
            <div className="relative aspect-[16/10] overflow-hidden rounded-3xl border border-[#EADCD4] bg-[#F8EFEA] shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                key={activeImage || event.coverImageUrl}
                src={resolveMediaImageUrl(activeImage || event.coverImageUrl)}
                alt={event.title}
                referrerPolicy="no-referrer"
                onError={(e) =>
                  handleDriveImageError(
                    e.currentTarget,
                    activeImage || event.coverImageUrl
                  )
                }
                className="h-full w-full object-cover"
              />
              <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                <span className="rounded-full bg-[#FFFDF9]/95 px-3.5 py-1 text-xs font-bold text-[#7A1C4B] shadow-sm">
                  {event.category}
                </span>
                {event.isDaytimeOutdoor && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#2E6F40] px-3 py-1 text-xs font-bold text-white shadow-sm">
                    <Sun className="h-3.5 w-3.5" />
                    Daytime Outdoor
                  </span>
                )}
              </div>
            </div>

            {galleryImages.length > 1 && (
              <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
                {galleryImages.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => setActiveImage(imgUrl)}
                    className={`relative h-20 w-28 shrink-0 overflow-hidden rounded-2xl border-2 transition cursor-pointer ${
                      (activeImage || event.coverImageUrl) === imgUrl
                        ? "border-[#7A1C4B] shadow-md"
                        : "border-[#EADCD4] opacity-75 hover:opacity-100"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imgUrl}
                      alt={`${event.title} preview ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      onError={(e) => handleDriveImageError(e.currentTarget, imgUrl)}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Title & Key Metadata */}
          <div className="rounded-3xl border border-[#EADCD4] bg-white p-6 sm:p-8">
            <h1 className="font-display text-3xl font-bold leading-tight text-[#1C1917] sm:text-4xl">
              {event.title}
            </h1>
            {event.subtitle && (
              <p className="mt-2 text-base text-[#57534E]">{event.subtitle}</p>
            )}

            <div className="mt-6 grid gap-4 border-y border-[#EADCD4] py-5 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F8EFEA] text-[#7A1C4B]">
                  <CalendarDays className="h-5 w-5" />
                </div>
                <div>
                  <span className="block text-xs font-semibold uppercase tracking-wide text-[#57534E]">
                    Date &amp; Time
                  </span>
                  <span className="text-sm font-bold text-[#1C1917]">
                    {formatEventDate(event.date)}
                  </span>
                  <span className="flex items-center gap-1 text-xs text-[#57534E]">
                    <Clock className="h-3 w-3" /> {event.time}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F8EFEA] text-[#2E6F40]">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <span className="block text-xs font-semibold uppercase tracking-wide text-[#57534E]">
                    Venue
                  </span>
                  <span className="text-sm font-bold text-[#1C1917]">
                    {event.venueName}
                  </span>
                  <span className="block text-xs text-[#57534E]">
                    {event.venueAddress}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6">
              <h2 className="font-display text-xl font-bold text-[#1C1917]">
                About This Gathering
              </h2>
              <p className="mt-2.5 leading-relaxed text-[#57534E]">
                {event.description}
              </p>
            </div>

            {event.highlights && event.highlights.length > 0 && (
              <div className="mt-6 rounded-2xl border border-[#EADCD4] bg-[#F8EFEA]/70 p-5">
                <h3 className="font-display flex items-center gap-2 text-lg font-bold text-[#7A1C4B]">
                  <Sparkles className="h-4 w-4" />
                  Celebration Highlights
                </h3>
                <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {event.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-sm text-[#1C1917]"
                    >
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#2E6F40]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-6 flex flex-wrap gap-4 text-xs font-medium text-[#57534E]">
              {event.dressCode && (
                <span className="rounded-full border border-[#EADCD4] bg-[#FFFDF9] px-3.5 py-1.5">
                  Dress Code: <strong className="text-[#1C1917]">{event.dressCode}</strong>
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EADCD4] bg-[#FFFDF9] px-3.5 py-1.5">
                <Users className="h-3.5 w-3.5 text-[#2E6F40]" />
                {event.bookedSeats} / {event.capacity} spots filled
              </span>
              <span className="rounded-full border border-[#EADCD4] bg-[#FFFDF9] px-3.5 py-1.5">
                Entry Fee: <strong className="text-[#7A1C4B]">{formatINR(event.price)}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Right: Sticky Integrated Booking Form */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24">
            <BookingForm
              event={event}
              onBooked={(reg) => {
                setEvent((prev) =>
                  prev
                    ? { ...prev, bookedSeats: prev.bookedSeats + reg.seats }
                    : prev
                );
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
