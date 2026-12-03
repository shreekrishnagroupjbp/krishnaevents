"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDownRight,
  CalendarHeart,
  ChevronLeft,
  ChevronRight,
  Images,
  MapPin,
  Phone,
  QrCode,
  Sparkles,
  Sun,
  Ticket,
} from "lucide-react";
import { listEvents, listMediaItems } from "@/lib/firebase/db";
import { handleDriveImageError, resolveMediaImageUrl } from "@/lib/drive-url";
import { UpcomingEventsSection } from "@/components/events/UpcomingEventsSection";
import { MediaGallerySection } from "@/components/gallery/MediaGallerySection";
import {
  EventsSectionShimmer,
  GallerySectionShimmer,
} from "@/components/ui/ShimmerSkeletons";
import { useAuth } from "@/components/providers/AuthProvider";
import type { EventItem, MediaItem } from "@/types";

const DEFAULT_HERO_SLIDES = [
  {
    url: "/images/hero-celebration.jpg",
    title: "Celebrations Crafted with Warmth",
    tag: "Signature Gatherings",
  },
  {
    url: "/images/event-kitty-party.jpg",
    title: "Vibrant Ladies' Kitty Soirées",
    tag: "Kitty Party",
  },
  {
    url: "/images/event-picnic.jpg",
    title: "Sunlit Botanical Garden Picnics",
    tag: "Daytime Outdoor",
  },
  {
    url: "/images/event-festive.jpg",
    title: "Festive Mixers & Family Evenings",
    tag: "Festive Celebration",
  },
];

export default function HomePage() {
  const { user, signInWithGoogle } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [slideIndex, setSlideIndex] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([listEvents(), listMediaItems()])
      .then(([evtList, mediaList]) => {
        if (!active) return;
        setEvents(evtList);
        setMedia(mediaList);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Build hero background slideshow exclusively from gallery photos marked showInHero = true
  const heroSlides = useMemo(() => {
    const galleryHeroPhotos = media
      .filter((m) => m.type === "photo" && m.showInHero === true && (m.url || m.driveFileId))
      .map((m) => ({
        url: resolveMediaImageUrl(m.url, m.driveFileId),
        title: m.title || "Krishna Events Celebration",
        tag: m.occasionTag || "Celebration Moment",
      }))
      .filter((s) => Boolean(s.url));

    const seen = new Set<string>();
    const unique = galleryHeroPhotos.filter((item) => {
      if (seen.has(item.url)) return false;
      seen.add(item.url);
      return true;
    });

    if (unique.length > 0) return unique.slice(0, 8);
    return DEFAULT_HERO_SLIDES;
  }, [media]);

  useEffect(() => {
    if (heroSlides.length <= 1) return;
    const timer = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % heroSlides.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [heroSlides.length]);

  const activeSlide = slideIndex % heroSlides.length;
  const currentHighlight = heroSlides[activeSlide] || DEFAULT_HERO_SLIDES[0];

  return (
    <div>
      {/* Full-Bleed Luminous Photo Hero */}
      <section className="relative min-h-[560px] overflow-hidden bg-[#1C1917] sm:min-h-[620px] lg:min-h-[670px]">
        {/* Background Photo Slideshow */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {heroSlides.map((slide, idx) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={`${slide.url}-${idx}`}
              src={slide.url}
              alt={slide.title}
              referrerPolicy="no-referrer"
              onError={(e) => handleDriveImageError(e.currentTarget, slide.url)}
              className={`absolute inset-0 h-full w-full object-cover transition-all duration-1000 ease-in-out ${
                idx === activeSlide
                  ? "opacity-100 scale-100 animate-ken-burns"
                  : "opacity-0 scale-105"
              }`}
            />
          ))}
          {/* Editorial Royal Plum & Espresso Gradient Scrim so photos shine vividly */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#1C1917]/88 via-[#5E1439]/62 to-[#1C1917]/30" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1C1917]/85 via-transparent to-[#1C1917]/40" />
        </div>

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pb-20 pt-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:pb-24 lg:pt-20">
          {/* Editorial Copy Column */}
          <div className="lg:col-span-7">
            <div className="animate-fade-up inline-flex flex-wrap items-center gap-2 rounded-full border border-[#FFFDF9]/25 bg-[#FFFDF9]/12 px-4 py-1.5 text-xs font-semibold tracking-wide text-[#FFFDF9] backdrop-blur-md">
              <Sun className="h-3.5 w-3.5 text-[#F5D68E]" />
              <span>Kitty Parties • Garden Picnics • Group Celebrations</span>
            </div>

            <h1 className="animate-fade-up-delay-1 font-display mt-5 text-4xl font-bold leading-[1.08] tracking-tight text-[#FFFDF9] sm:text-5xl lg:text-[3.75rem]">
              Warm Gatherings,{" "}
              <span className="block italic text-[#F5D68E]">
                Thoughtfully Celebrated.
              </span>
            </h1>

            <p className="animate-fade-up-delay-2 mt-5 max-w-xl text-base leading-relaxed text-[#F8EFEA]/90 sm:text-lg">
              Join sunlit botanical picnics, ladies&apos; kitty soirées, and unforgettable
              festive evenings curated by{" "}
              <strong className="font-semibold text-white">Kajal Vishwakarma</strong> in{" "}
              <strong className="font-semibold text-white">Jabalpur</strong>.
            </p>

            {/* Primary CTAs */}
            <div className="animate-fade-up-delay-2 mt-8 flex flex-wrap items-center gap-3.5">
              <a
                href="#events"
                className="inline-flex items-center gap-2 rounded-full bg-[#7A1C4B] px-7 py-3.5 text-sm font-semibold text-[#FFFDF9] shadow-lg ring-1 ring-[#C89B3C]/50 transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#5E1439] hover:shadow-xl"
              >
                <CalendarHeart className="h-4 w-4 text-[#F5D68E]" />
                Explore Upcoming Events
                <ArrowDownRight className="h-4 w-4" />
              </a>

              {!user ? (
                <button
                  type="button"
                  onClick={signInWithGoogle}
                  className="inline-flex items-center gap-2 rounded-full border border-[#FFFDF9]/35 bg-[#FFFDF9]/15 px-6 py-3.5 text-sm font-semibold text-[#FFFDF9] backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#FFFDF9] hover:text-[#7A1C4B] cursor-pointer"
                >
                  <Sparkles className="h-4 w-4 text-[#F5D68E]" />
                  Sign in with Google
                </button>
              ) : (
                <Link
                  href="/my-tickets"
                  className="inline-flex items-center gap-2 rounded-full border border-[#FFFDF9]/35 bg-[#FFFDF9]/15 px-6 py-3.5 text-sm font-semibold text-[#FFFDF9] backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#FFFDF9] hover:text-[#7A1C4B]"
                >
                  <Ticket className="h-4 w-4 text-[#F5D68E]" />
                  View My Passes
                </Link>
              )}
            </div>
          </div>

          {/* Right: Frosted Glass Slideshow Controls & Live Preview Strip */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-[#FFFDF9]/20 bg-[#1C1917]/50 p-5 text-[#FFFDF9] shadow-2xl backdrop-blur-xl">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2E6F40]/90 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                  <Sparkles className="h-3 w-3 text-[#F5D68E]" />
                  {currentHighlight.tag}
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Previous highlight"
                    onClick={() =>
                      setSlideIndex(
                        (activeSlide - 1 + heroSlides.length) % heroSlides.length
                      )
                    }
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white transition hover:bg-[#7A1C4B] cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next highlight"
                    onClick={() => setSlideIndex((activeSlide + 1) % heroSlides.length)}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white transition hover:bg-[#7A1C4B] cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <h2 className="font-display mt-3.5 text-xl font-bold leading-snug text-white">
                {currentHighlight.title}
              </h2>
              <p className="mt-1 text-xs text-[#F8EFEA]/80">
                Real celebration moments &amp; curated experiences across Jabalpur.
              </p>

              {/* Clickable Background Photo Thumbnails */}
              <div className="mt-4 grid grid-cols-4 gap-2">
                {heroSlides.slice(0, 4).map((slide, idx) => (
                  <button
                    key={`thumb-${slide.url}-${idx}`}
                    type="button"
                    onClick={() => setSlideIndex(idx)}
                    className={`group relative aspect-[4/3] overflow-hidden rounded-xl border-2 transition cursor-pointer ${
                      idx === activeSlide
                        ? "border-[#F5D68E] ring-2 ring-[#F5D68E]/40"
                        : "border-white/20 opacity-70 hover:opacity-100"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={slide.url}
                      alt={slide.title}
                      referrerPolicy="no-referrer"
                      onError={(e) => handleDriveImageError(e.currentTarget, slide.url)}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                    />
                  </button>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-white/15 pt-3.5 text-xs">
                {loading ? (
                  <span className="shimmer-dark inline-block h-4 w-36 rounded-full" />
                ) : (
                  <span className="text-[#F8EFEA]/80">
                    {media.length > 0
                      ? `${media.length} Memories in Gallery`
                      : "Curated Social Experiences"}
                  </span>
                )}
                <Link
                  href="/gallery"
                  className="inline-flex items-center gap-1.5 font-semibold text-[#F5D68E] transition hover:underline"
                >
                  <Images className="h-3.5 w-3.5" />
                  Open Full Gallery →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Floating Ivory Highlights Bar */}
      <div className="relative z-10 mx-auto -mt-10 max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-4 rounded-3xl border border-[#EADCD4] bg-[#FFFDF9]/95 p-5 shadow-xl backdrop-blur-md sm:grid-cols-3 sm:divide-x sm:divide-[#EADCD4]">
          <div className="flex items-start gap-3 sm:pr-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#F8EFEA] text-[#7A1C4B]">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#1C1917]">Instant QR Booking</h3>
              <p className="mt-0.5 text-xs text-[#57534E]">
                Scan, pay &amp; submit your transaction ID in seconds
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 sm:px-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#2E6F40]/12 text-[#2E6F40]">
              <Ticket className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#1C1917]">Digital Entry Pass</h3>
              <p className="mt-0.5 text-xs text-[#57534E]">
                Downloadable pass sent directly to your email &amp; My Passes
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 sm:pl-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#C89B3C]/15 text-[#7A1C4B]">
              <Phone className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#1C1917]">+91 94796 27275</h3>
              <p className="mt-0.5 flex items-center gap-1 text-xs text-[#57534E]">
                <MapPin className="h-3 w-3 text-[#2E6F40]" />
                Kajal Vishwakarma • Jabalpur
              </p>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <>
          <EventsSectionShimmer />
          <GallerySectionShimmer compact={true} />
        </>
      ) : (
        <>
          <UpcomingEventsSection events={events} />
          <MediaGallerySection media={media} compact={true} />
        </>
      )}
    </div>
  );
}
