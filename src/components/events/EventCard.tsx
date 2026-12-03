"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  Check,
  Clock,
  MapPin,
  Share2,
  Sun,
  Users,
} from "lucide-react";
import { formatEventDate, formatINR } from "@/lib/format";
import { handleDriveImageError, resolveMediaImageUrl } from "@/lib/drive-url";
import type { EventItem } from "@/types";

export function EventCard({ event }: { event: EventItem }) {
  const [copied, setCopied] = useState(false);
  const seatsLeft = Math.max(0, event.capacity - event.bookedSeats);
  const eventHref = `/events/${event.slug || event.id}`;

  const handleShare = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}${eventHref}`
        : eventHref;

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: event.title,
          text: `${event.title} — ${formatEventDate(event.date)} at ${event.venueName}`,
          url,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }

    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-[#EADCD4] bg-[#F8EFEA] shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
      {/* Cover Image */}
      <Link href={eventHref} className="shimmer-box relative block aspect-[16/10] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={resolveMediaImageUrl(event.coverImageUrl)}
          alt={event.title}
          referrerPolicy="no-referrer"
          onError={(e) => handleDriveImageError(e.currentTarget, event.coverImageUrl)}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1C1917]/55 via-transparent to-transparent" />

        {/* Top Badges */}
        <div className="absolute left-3.5 right-3.5 top-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-[#FFFDF9]/95 px-3 py-1 text-xs font-semibold text-[#7A1C4B] shadow-sm backdrop-blur">
              {event.category}
            </span>
            {event.isDaytimeOutdoor && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#2E6F40] px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
                <Sun className="h-3 w-3" />
                Daytime Outdoor
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleShare}
            title="Share event link"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#FFFDF9]/90 text-[#1C1917] shadow-sm backdrop-blur transition hover:bg-[#7A1C4B] hover:text-white cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
          </button>
        </div>

        {/* Price Pill */}
        <div className="absolute bottom-3 left-3.5 rounded-full bg-[#1C1917]/85 px-3 py-1 text-xs font-bold text-[#FFFDF9] backdrop-blur">
          {event.price > 0 ? `${formatINR(event.price)} / person` : "Complimentary Entry"}
        </div>
      </Link>

      {/* Body */}
      <div className="flex flex-1 flex-col p-5">
        <Link href={eventHref}>
          <h3 className="font-display text-xl font-bold leading-snug text-[#1C1917] transition-colors group-hover:text-[#7A1C4B]">
            {event.title}
          </h3>
        </Link>
        {event.subtitle && (
          <p className="mt-1.5 line-clamp-2 text-sm text-[#57534E]">{event.subtitle}</p>
        )}

        <div className="mt-4 space-y-2 border-t border-[#EADCD4] pt-4 text-xs font-medium text-[#1C1917]">
          <div className="flex items-center gap-2 text-[#57534E]">
            <CalendarDays className="h-4 w-4 shrink-0 text-[#7A1C4B]" />
            <span>{formatEventDate(event.date)}</span>
            <span className="text-[#EADCD4]">•</span>
            <Clock className="h-3.5 w-3.5 shrink-0 text-[#7A1C4B]" />
            <span className="truncate">{event.time}</span>
          </div>
          <div className="flex items-center gap-2 text-[#57534E]">
            <MapPin className="h-4 w-4 shrink-0 text-[#2E6F40]" />
            <span className="truncate">
              {event.venueName}, {event.city}
            </span>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#2E6F40]">
            <Users className="h-4 w-4" />
            <span>{seatsLeft > 0 ? `${seatsLeft} spots left` : "Waitlist / Full"}</span>
          </div>

          <Link
            href={eventHref}
            className="inline-flex items-center justify-center rounded-full bg-[#7A1C4B] px-5 py-2.5 text-xs font-semibold text-[#FFFDF9] shadow-sm transition hover:bg-[#5E1439]"
          >
            View Details &amp; Book
          </Link>
        </div>
      </div>
    </article>
  );
}
