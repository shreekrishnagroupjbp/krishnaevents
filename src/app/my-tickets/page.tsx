"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarHeart, Loader2, Sparkles, Ticket } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { listUserRegistrations } from "@/lib/firebase/db";
import { EventTicketCard } from "@/components/tickets/EventTicketCard";
import type { Registration } from "@/types";

export default function MyTicketsPage() {
  const { user, loading: authLoading, signInWithGoogle } = useAuth();
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loadedUid, setLoadedUid] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "approved" | "pending_approval">("all");

  useEffect(() => {
    if (authLoading || !user) return;
    let active = true;
    listUserRegistrations(user.uid)
      .then((items) => {
        if (active) {
          setRegistrations(items);
          setLoadedUid(user.uid);
        }
      })
      .catch(() => {
        if (active) setLoadedUid(user.uid);
      });
    return () => {
      active = false;
    };
  }, [user, authLoading]);

  const loading = authLoading || Boolean(user && loadedUid !== user.uid);
  const visibleRegistrations = user ? registrations : [];
  const filtered = visibleRegistrations.filter((r) =>
    filter === "all" ? true : r.status === filter
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EADCD4] bg-[#F8EFEA] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#7A1C4B]">
            <Ticket className="h-3.5 w-3.5" />
            Bookings &amp; Entry Passes
          </span>
          <h1 className="font-display mt-3 text-3xl font-bold text-[#1C1917] sm:text-4xl">
            My Event Passes
          </h1>
          <p className="mt-1.5 text-sm text-[#57534E]">
            Once your booking is confirmed, download your mobile-ready celebration pass for
            quick entry at the venue.
          </p>
        </div>

        {user && registrations.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "all", label: "All Passes" },
                { id: "approved", label: "Confirmed" },
                { id: "pending_approval", label: "Pending" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                  filter === tab.id
                    ? "bg-[#7A1C4B] text-white"
                    : "border border-[#EADCD4] bg-[#F8EFEA] text-[#1C1917]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <div className="mt-12 flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-[#7A1C4B]" />
        </div>
      ) : !user ? (
        <div className="mt-10 rounded-3xl border border-[#EADCD4] bg-[#F8EFEA] p-12 text-center">
          <Sparkles className="mx-auto h-10 w-10 text-[#7A1C4B]" />
          <h2 className="font-display mt-4 text-2xl font-bold text-[#1C1917]">
            Sign in to View Your Passes
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#57534E]">
            Sign in with Google to view your bookings, download celebration passes, and
            track arrival confirmation.
          </p>
          <button
            type="button"
            onClick={signInWithGoogle}
            className="mt-6 rounded-full bg-[#7A1C4B] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#5E1439] cursor-pointer"
          >
            Sign in with Google
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-dashed border-[#EADCD4] bg-[#F8EFEA]/60 p-12 text-center">
          <CalendarHeart className="mx-auto h-10 w-10 text-[#7A1C4B]" />
          <h2 className="font-display mt-4 text-2xl font-bold text-[#1C1917]">
            No Passes Here Yet
          </h2>
          <p className="mt-2 text-sm text-[#57534E]">
            Explore upcoming kitty parties, picnics, and festive mixers to reserve your spot.
          </p>
          <Link
            href="/#events"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#7A1C4B] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#5E1439]"
          >
            Browse Upcoming Events
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-6">
          {filtered.map((reg) => (
            <EventTicketCard key={reg.id} registration={reg} />
          ))}
        </div>
      )}
    </div>
  );
}
