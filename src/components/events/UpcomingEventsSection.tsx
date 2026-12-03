"use client";

import React, { useMemo, useState } from "react";
import { Phone, Search, Sparkles, Sun } from "lucide-react";
import { EventCard } from "./EventCard";
import type { EventCategory, EventItem } from "@/types";

const CATEGORIES: Array<"All" | EventCategory> = [
  "All",
  "Kitty Party",
  "Picnic",
  "Festive Celebration",
  "Brunch & Games",
  "Family Gathering",
];

export function UpcomingEventsSection({ events }: { events: EventItem[] }) {
  const [selectedCategory, setSelectedCategory] = useState<"All" | EventCategory>("All");
  const [daytimeOnly, setDaytimeOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((event) => {
      if (selectedCategory !== "All" && event.category !== selectedCategory) {
        return false;
      }
      if (daytimeOnly && !event.isDaytimeOutdoor) {
        return false;
      }
      if (q) {
        const hay = `${event.title} ${event.subtitle || ""} ${event.venueName} ${event.city} ${event.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [events, selectedCategory, daytimeOnly, searchQuery]);

  return (
    <section id="events" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EADCD4] bg-[#F8EFEA] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#7A1C4B]">
            <Sparkles className="h-3.5 w-3.5" />
            Curated Gatherings
          </span>
          <h2 className="font-display mt-3 text-3xl font-bold text-[#1C1917] sm:text-4xl">
            Upcoming Events &amp; Socials
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-[#57534E] sm:text-base">
            Select any event below to view photos, venue details, and reserve your seats.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#57534E]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search kitty party, picnic, venue..."
            className="w-full rounded-full border border-[#EADCD4] bg-white py-2.5 pl-10 pr-4 text-sm text-[#1C1917] placeholder:text-[#57534E]/70 focus:border-[#7A1C4B] focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition-all duration-200 cursor-pointer ${
                  active
                    ? "bg-[#7A1C4B] text-[#FFFDF9] shadow-sm"
                    : "border border-[#EADCD4] bg-[#F8EFEA] text-[#1C1917] hover:border-[#7A1C4B]/40"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setDaytimeOnly((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-all duration-200 cursor-pointer ${
            daytimeOnly
              ? "bg-[#2E6F40] text-white shadow-sm"
              : "border border-[#EADCD4] bg-white text-[#2E6F40] hover:bg-[#F8EFEA]"
          }`}
        >
          <Sun className="h-3.5 w-3.5" />
          Daytime &amp; Outdoor Only
        </button>
      </div>

      {events.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-dashed border-[#EADCD4] bg-[#F8EFEA]/60 p-12 text-center">
          <Sparkles className="mx-auto h-9 w-9 text-[#7A1C4B]" />
          <p className="font-display mt-3 text-2xl font-bold text-[#1C1917]">
            New Gatherings Coming Soon
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#57534E]">
            Our upcoming kitty parties, picnics, and celebrations in Jabalpur are being
            prepared. Reach out to Kajal Vishwakarma for private group bookings.
          </p>
          <a
            href="tel:+919479627275"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#7A1C4B] px-6 py-2.5 text-xs font-semibold text-white transition hover:bg-[#5E1439]"
          >
            <Phone className="h-3.5 w-3.5" />
            Call +91 94796 27275
          </a>
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-dashed border-[#EADCD4] bg-[#F8EFEA]/60 p-12 text-center">
          <p className="font-display text-xl font-semibold text-[#1C1917]">
            No matching gatherings found
          </p>
          <p className="mt-1 text-sm text-[#57534E]">
            Try clearing your category filter or search term to view all upcoming events.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("All");
              setDaytimeOnly(false);
              setSearchQuery("");
            }}
            className="mt-4 rounded-full bg-[#7A1C4B] px-5 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {filteredEvents.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </section>
  );
}
