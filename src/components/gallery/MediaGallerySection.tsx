"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Film,
  Image as ImageIcon,
  Images,
  Play,
  Sparkles,
  X,
  ZoomIn,
} from "lucide-react";
import {
  extractDriveFileIdFromUrl,
  handleDriveImageError,
  resolveDriveEmbedUrl,
  resolveDriveViewUrl,
  resolveMediaImageUrl,
} from "@/lib/drive-url";
import type { EventCategory, MediaItem } from "@/types";

const OCCASIONS: Array<"All" | EventCategory> = [
  "All",
  "Kitty Party",
  "Picnic",
  "Festive Celebration",
  "Brunch & Games",
  "Family Gathering",
];

function GalleryThumb({
  item,
  featured,
}: {
  item: MediaItem;
  featured: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const src = resolveMediaImageUrl(item.thumbnailUrl || item.url, item.driveFileId);

  if (!src || failed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#7A1C4B] via-[#5E1439] to-[#2E6F40] p-6 text-center text-[#FFFDF9]">
        {item.type === "video" ? (
          <Film className="h-10 w-10 text-[#F5D68E]" />
        ) : (
          <ImageIcon className="h-10 w-10 text-[#F5D68E]" />
        )}
        <p className="font-display mt-2 text-base font-bold">{item.title}</p>
      </div>
    );
  }

  return (
    <div className="shimmer-box h-full w-full">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={item.title}
        referrerPolicy="no-referrer"
        onError={(e) => {
          if (
            !handleDriveImageError(
              e.currentTarget,
              item.thumbnailUrl || item.url,
              item.driveFileId
            )
          ) {
            setFailed(true);
          }
        }}
        className={`h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 ${
          featured ? "min-h-[280px]" : ""
        }`}
      />
    </div>
  );
}

export function MediaGallerySection({
  media,
  compact = false,
}: {
  media: MediaItem[];
  compact?: boolean;
}) {
  const [typeFilter, setTypeFilter] = useState<"all" | "photo" | "video">("all");
  const [occasionFilter, setOccasionFilter] = useState<"All" | EventCategory>("All");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const filtered = useMemo(() => {
    const list = media.filter((item) => {
      if (typeFilter !== "all" && item.type !== typeFilter) return false;
      if (occasionFilter !== "All" && item.occasionTag !== occasionFilter) return false;
      return true;
    });
    return compact ? list.slice(0, 7) : list;
  }, [media, typeFilter, occasionFilter, compact]);

  const activeItem = activeIndex !== null ? filtered[activeIndex] ?? null : null;

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveIndex(null);
      if (e.key === "ArrowRight") {
        setActiveIndex((prev) =>
          prev === null ? null : (prev + 1) % filtered.length
        );
      }
      if (e.key === "ArrowLeft") {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + filtered.length) % filtered.length
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, filtered.length]);

  const activeDriveId = activeItem
    ? extractDriveFileIdFromUrl(activeItem.driveFileId) ||
      extractDriveFileIdFromUrl(activeItem.url) ||
      extractDriveFileIdFromUrl(activeItem.embedUrl)
    : null;
  const activeEmbedUrl = activeItem
    ? resolveDriveEmbedUrl(activeItem.url, activeItem.driveFileId, activeItem.embedUrl)
    : null;
  const activeDriveView = activeItem
    ? resolveDriveViewUrl(activeItem.url, activeItem.driveFileId)
    : null;
  const activeImageSrc = activeItem
    ? resolveMediaImageUrl(activeItem.url || activeItem.thumbnailUrl, activeItem.driveFileId)
    : "";

  return (
    <section
      id="gallery"
      className="relative border-t border-[#EADCD4] bg-gradient-to-b from-[#F8EFEA]/80 via-[#FFFDF9] to-[#F8EFEA]/60 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C89B3C]/40 bg-[#FFFDF9] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#7A1C4B] shadow-2xs">
              <Sparkles className="h-3.5 w-3.5 text-[#C89B3C]" />
              Celebration Memories
            </span>
            <h2 className="font-display mt-3 text-3xl font-bold text-[#1C1917] sm:text-4xl">
              Photo &amp; Video Gallery
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[#57534E] sm:text-base">
              Relive candid laughter, sunlit garden picnics, and joyful festive evenings from
              Krishna Events.
            </p>
          </div>

          {compact && media.length > 0 && (
            <Link
              href="/gallery"
              className="inline-flex items-center gap-2 self-start rounded-full bg-[#7A1C4B] px-5 py-2.5 text-xs font-semibold text-[#FFFDF9] shadow-sm transition hover:-translate-y-0.5 hover:bg-[#5E1439]"
            >
              Open Full Gallery ({media.length})
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>

        {/* Refined Filters */}
        <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-[#EADCD4] bg-[#FFFDF9]/90 p-3 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex self-start rounded-full border border-[#EADCD4] bg-[#F8EFEA] p-1">
            {[
              { id: "all", label: "All", icon: Images },
              { id: "photo", label: "Photos", icon: ImageIcon },
              { id: "video", label: "Videos", icon: Film },
            ].map((t) => {
              const Icon = t.icon;
              const active = typeFilter === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTypeFilter(t.id as typeof typeFilter);
                    setActiveIndex(null);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    active
                      ? "bg-[#7A1C4B] text-white shadow-xs"
                      : "text-[#57534E] hover:text-[#1C1917]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {OCCASIONS.map((occ) => (
              <button
                key={occ}
                type="button"
                onClick={() => {
                  setOccasionFilter(occ);
                  setActiveIndex(null);
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  occasionFilter === occ
                    ? "bg-[#2E6F40] text-white shadow-xs"
                    : "border border-[#EADCD4] bg-[#FFFDF9] text-[#1C1917] hover:border-[#7A1C4B]/40"
                }`}
              >
                {occ}
              </button>
            ))}
          </div>
        </div>

        {media.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-dashed border-[#EADCD4] bg-[#FFFDF9] p-12 text-center">
            <Images className="mx-auto h-9 w-9 text-[#7A1C4B]" />
            <p className="font-display mt-3 text-xl font-bold text-[#1C1917]">
              Gallery Memories Coming Soon
            </p>
            <p className="mt-1 text-sm text-[#57534E]">
              Photos and highlight videos from our gatherings will appear here soon.
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-dashed border-[#EADCD4] bg-[#FFFDF9] p-12 text-center">
            <p className="font-display text-lg font-bold text-[#1C1917]">
              No photos or videos match this filter
            </p>
            <button
              type="button"
              onClick={() => {
                setTypeFilter("all");
                setOccasionFilter("All");
              }}
              className="mt-4 rounded-full bg-[#7A1C4B] px-5 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              Show All Memories
            </button>
          </div>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-12">
            {filtered.map((item, idx) => {
              const isFeatured = idx === 0 && filtered.length >= 3;
              const colSpanClass = isFeatured
                ? "sm:col-span-2 lg:col-span-6 lg:row-span-2"
                : "lg:col-span-3";

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`group relative overflow-hidden rounded-3xl border border-[#EADCD4] bg-[#FFFDF9] text-left shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#C89B3C]/60 hover:shadow-xl cursor-pointer ${colSpanClass}`}
                >
                  <div
                    className={`relative h-full w-full overflow-hidden bg-[#EADCD4]/30 ${
                      isFeatured ? "aspect-[4/3] lg:aspect-auto lg:min-h-[420px]" : "aspect-[4/3]"
                    }`}
                  >
                    <GalleryThumb item={item} featured={isFeatured} />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#1C1917]/80 via-[#1C1917]/15 to-transparent" />

                    <span
                      className={`absolute left-3.5 top-3.5 inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold text-white shadow-sm backdrop-blur-sm ${
                        item.type === "video" ? "bg-[#7A1C4B]/90" : "bg-[#2E6F40]/90"
                      }`}
                    >
                      {item.type === "video" ? (
                        <>
                          <Film className="h-3 w-3" /> Video
                        </>
                      ) : (
                        <>
                          <ImageIcon className="h-3 w-3" /> Photo
                        </>
                      )}
                    </span>

                    <div className="absolute inset-0 flex items-center justify-center">
                      {item.type === "video" ? (
                        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#7A1C4B]/90 text-white shadow-lg ring-4 ring-white/30 transition-transform duration-300 group-hover:scale-110">
                          <Play className="ml-0.5 h-6 w-6 fill-current" />
                        </span>
                      ) : (
                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FFFDF9]/95 text-[#7A1C4B] opacity-0 shadow-md transition-all duration-300 group-hover:scale-105 group-hover:opacity-100">
                          <ZoomIn className="h-5 w-5" />
                        </span>
                      )}
                    </div>

                    <div className="absolute bottom-3.5 left-4 right-4 text-white">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#F5D68E]">
                        {item.occasionTag}
                        {item.eventName ? ` • ${item.eventName}` : ""}
                      </p>
                      <h3
                        className={`font-display font-bold leading-snug ${
                          isFeatured ? "text-xl sm:text-2xl" : "text-base sm:text-lg"
                        }`}
                      >
                        {item.title}
                      </h3>
                      {isFeatured && item.caption && (
                        <p className="mt-1 line-clamp-2 text-xs text-[#F8EFEA]/85">
                          {item.caption}
                        </p>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Cinema Lightbox Modal */}
      {activeItem && activeIndex !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/92 p-4 backdrop-blur-md"
          onClick={() => setActiveIndex(null)}
        >
          <div
            className="relative w-full max-w-4xl overflow-hidden rounded-3xl border border-[#EADCD4]/30 bg-[#FFFDF9] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#EADCD4] bg-[#F8EFEA] px-5 py-3.5">
              <div className="min-w-0">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#7A1C4B]">
                  {activeItem.occasionTag}
                  {activeItem.eventName ? ` • ${activeItem.eventName}` : ""}
                </span>
                <h3 className="font-display truncate text-lg font-bold text-[#1C1917]">
                  {activeItem.title}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                {activeDriveView && (
                  <a
                    href={activeDriveView}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border border-[#EADCD4] bg-white px-3 py-1.5 text-xs font-semibold text-[#7A1C4B] transition hover:border-[#7A1C4B]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Open in Drive</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setActiveIndex(null)}
                  className="rounded-full border border-[#EADCD4] bg-white p-2 text-[#1C1917] transition hover:bg-[#7A1C4B] hover:text-white cursor-pointer"
                  aria-label="Close viewer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="relative flex max-h-[68vh] min-h-[320px] items-center justify-center bg-[#1C1917]">
              {activeItem.type === "video" ? (
                activeDriveId && activeEmbedUrl ? (
                  <iframe
                    key={activeEmbedUrl}
                    src={activeEmbedUrl}
                    title={activeItem.title}
                    className="aspect-video max-h-[68vh] w-full border-0"
                    allow="autoplay; fullscreen"
                    allowFullScreen
                  />
                ) : (
                  <video
                    key={activeImageSrc}
                    src={activeImageSrc}
                    poster={resolveMediaImageUrl(activeItem.thumbnailUrl, activeItem.driveFileId)}
                    controls
                    autoPlay
                    playsInline
                    className="max-h-[68vh] w-full object-contain"
                  />
                )
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={activeImageSrc}
                  src={activeImageSrc}
                  alt={activeItem.title}
                  referrerPolicy="no-referrer"
                  onError={(e) =>
                    handleDriveImageError(
                      e.currentTarget,
                      activeItem.url || activeItem.thumbnailUrl,
                      activeItem.driveFileId
                    )
                  }
                  className="max-h-[68vh] w-auto object-contain"
                />
              )}

              {filtered.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveIndex(
                        (activeIndex - 1 + filtered.length) % filtered.length
                      )
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2.5 text-[#1C1917] shadow-lg transition hover:bg-[#7A1C4B] hover:text-white cursor-pointer"
                    aria-label="Previous"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveIndex((activeIndex + 1) % filtered.length)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2.5 text-[#1C1917] shadow-lg transition hover:bg-[#7A1C4B] hover:text-white cursor-pointer"
                    aria-label="Next"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>

            {(activeItem.caption || activeItem.capturedDate) && (
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#FFFDF9] px-6 py-3.5 text-xs text-[#57534E]">
                <p>{activeItem.caption}</p>
                {activeItem.capturedDate && (
                  <span className="font-semibold text-[#7A1C4B]">
                    {activeItem.capturedDate}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
