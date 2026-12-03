import React from "react";

/** Single rounded shimmer bar/block using the site's warm ivory/blush gradient. */
export function ShimmerBlock({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`shimmer-box ${className}`} />;
}

/** Shimmer placeholder matching an EventCard layout. */
export function EventCardShimmer() {
  return (
    <div className="overflow-hidden rounded-3xl border border-[#EADCD4] bg-[#F8EFEA] shadow-sm">
      <ShimmerBlock className="aspect-[16/10] w-full" />
      <div className="space-y-3 p-5">
        <ShimmerBlock className="h-6 w-4/5 rounded-lg" />
        <ShimmerBlock className="h-4 w-full rounded-md" />
        <ShimmerBlock className="h-4 w-2/3 rounded-md" />
        <div className="space-y-2 border-t border-[#EADCD4] pt-4">
          <ShimmerBlock className="h-3.5 w-3/4 rounded-md" />
          <ShimmerBlock className="h-3.5 w-2/3 rounded-md" />
        </div>
        <div className="flex items-center justify-between pt-2">
          <ShimmerBlock className="h-5 w-24 rounded-full" />
          <ShimmerBlock className="h-9 w-28 rounded-full" />
        </div>
      </div>
    </div>
  );
}

/** Shimmer skeleton for the UpcomingEventsSection on HomePage. */
export function EventsSectionShimmer() {
  return (
    <section
      aria-label="Loading upcoming events"
      className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="space-y-3">
          <ShimmerBlock className="h-6 w-36 rounded-full" />
          <ShimmerBlock className="h-9 w-72 rounded-xl sm:w-96" />
          <ShimmerBlock className="h-4 w-64 rounded-md sm:w-80" />
        </div>
        <ShimmerBlock className="h-10 w-full rounded-full md:w-72" />
      </div>

      <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {["w-16", "w-24", "w-20", "w-32", "w-28"].map((widthClass, idx) => (
            <ShimmerBlock
              key={idx}
              className={`h-9 rounded-full ${widthClass}`}
            />
          ))}
        </div>
        <ShimmerBlock className="h-9 w-44 rounded-full" />
      </div>

      <div className="mt-8 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <EventCardShimmer key={i} />
        ))}
      </div>
    </section>
  );
}

/** Shimmer skeleton for the MediaGallerySection (home compact or full /gallery page). */
export function GallerySectionShimmer({ compact = false }: { compact?: boolean }) {
  const tileCount = compact ? 7 : 9;
  return (
    <section
      aria-label="Loading celebration gallery"
      className="border-t border-[#EADCD4] bg-gradient-to-b from-[#F8EFEA]/80 via-[#FFFDF9] to-[#F8EFEA]/60 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="space-y-3">
            <ShimmerBlock className="h-6 w-40 rounded-full" />
            <ShimmerBlock className="h-9 w-64 rounded-xl sm:w-80" />
            <ShimmerBlock className="h-4 w-72 rounded-md sm:w-96" />
          </div>
          {compact && <ShimmerBlock className="h-10 w-40 rounded-full" />}
        </div>

        <div className="mt-7 flex flex-wrap gap-2">
          {[68, 84, 84, 96, 112].map((_, idx) => (
            <ShimmerBlock key={idx} className="h-9 w-24 rounded-full" />
          ))}
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: tileCount }).map((_, idx) => (
            <ShimmerBlock
              key={idx}
              className={`rounded-3xl border border-[#EADCD4] ${
                idx === 0
                  ? "aspect-[4/3] sm:col-span-2 lg:row-span-2 lg:aspect-auto lg:min-h-[340px]"
                  : "aspect-[4/3]"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

/** Shimmer skeleton for the Event Detail + BookingForm page. */
export function EventDetailShimmer() {
  return (
    <div
      aria-label="Loading event details"
      className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <ShimmerBlock className="h-9 w-40 rounded-full" />
        <div className="flex gap-2">
          <ShimmerBlock className="h-9 w-36 rounded-full" />
          <ShimmerBlock className="h-9 w-28 rounded-full" />
        </div>
      </div>

      <div className="grid gap-10 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <ShimmerBlock className="aspect-[16/10] w-full rounded-3xl border border-[#EADCD4]" />
          <div className="flex gap-3">
            {[0, 1, 2].map((i) => (
              <ShimmerBlock key={i} className="h-16 w-24 rounded-xl" />
            ))}
          </div>
          <div className="space-y-4 rounded-3xl border border-[#EADCD4] bg-[#F8EFEA] p-6 sm:p-8">
            <ShimmerBlock className="h-6 w-28 rounded-full" />
            <ShimmerBlock className="h-10 w-4/5 rounded-xl" />
            <ShimmerBlock className="h-4 w-full rounded-md" />
            <ShimmerBlock className="h-4 w-3/4 rounded-md" />
            <div className="grid gap-3 pt-4 sm:grid-cols-2">
              {[0, 1, 2, 3].map((i) => (
                <ShimmerBlock key={i} className="h-16 rounded-2xl" />
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="space-y-5 rounded-3xl border border-[#EADCD4] bg-[#F8EFEA] p-6 sm:p-7">
            <ShimmerBlock className="h-7 w-48 rounded-lg" />
            <ShimmerBlock className="h-4 w-64 rounded-md" />
            <ShimmerBlock className="h-12 w-full rounded-2xl" />
            <ShimmerBlock className="h-12 w-full rounded-2xl" />
            <ShimmerBlock className="h-24 w-full rounded-2xl" />
            <ShimmerBlock className="h-12 w-full rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Shimmer skeleton for My Event Passes list. */
export function TicketsListShimmer() {
  return (
    <div aria-label="Loading passes" className="mt-8 space-y-6">
      {[0, 1].map((i) => (
        <div
          key={i}
          className="overflow-hidden rounded-3xl border border-[#EADCD4] bg-[#F8EFEA] shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-[#EADCD4] px-5 py-3.5">
            <ShimmerBlock className="h-4 w-44 rounded-md" />
            <ShimmerBlock className="h-6 w-28 rounded-full" />
          </div>
          <div className="grid gap-5 p-5 sm:grid-cols-12 sm:items-center">
            <ShimmerBlock className="aspect-[16/10] w-full rounded-2xl sm:col-span-4" />
            <div className="space-y-3 sm:col-span-5">
              <ShimmerBlock className="h-6 w-3/4 rounded-lg" />
              <ShimmerBlock className="h-4 w-2/3 rounded-md" />
              <ShimmerBlock className="h-4 w-1/2 rounded-md" />
            </div>
            <div className="flex flex-col gap-2.5 sm:col-span-3">
              <ShimmerBlock className="h-10 w-full rounded-full" />
              <ShimmerBlock className="h-9 w-full rounded-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/** Shimmer skeleton for the Member Profile page. */
export function ProfileShimmer() {
  return (
    <div
      aria-label="Loading member profile"
      className="mx-auto max-w-3xl px-4 py-12 sm:px-6"
    >
      <div className="rounded-3xl border border-[#EADCD4] bg-[#F8EFEA] p-6 sm:p-10">
        <div className="flex flex-col gap-4 border-b border-[#EADCD4] pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <ShimmerBlock className="h-16 w-16 rounded-2xl" />
            <div className="space-y-2">
              <ShimmerBlock className="h-7 w-44 rounded-lg" />
              <ShimmerBlock className="h-4 w-56 rounded-md" />
              <ShimmerBlock className="h-5 w-28 rounded-full" />
            </div>
          </div>
          <ShimmerBlock className="h-9 w-28 rounded-full" />
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="space-y-2">
              <ShimmerBlock className="h-3.5 w-28 rounded-md" />
              <ShimmerBlock className="h-11 w-full rounded-xl" />
            </div>
          ))}
        </div>
        <ShimmerBlock className="mt-6 h-12 w-full rounded-full sm:w-48" />
      </div>
    </div>
  );
}
