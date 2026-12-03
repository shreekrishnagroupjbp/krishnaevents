"use client";

import React, { useEffect, useRef, useState } from "react";
import JsBarcode from "jsbarcode";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
  Loader2,
  MapPin,
  ScanLine,
  Sparkles,
  UserCheck,
  XCircle,
} from "lucide-react";
import { formatDateTime, formatEventDate, formatINR } from "@/lib/format";
import { handleDriveImageError, resolveMediaImageUrl } from "@/lib/drive-url";
import { downloadCelebrationTicketPng } from "@/lib/ticket-generator";
import type { Registration } from "@/types";

export function EventTicketCard({ registration }: { registration: Registration }) {
  const barcodeSvgRef = useRef<SVGSVGElement | null>(null);
  const [downloading, setDownloading] = useState(false);

  const isApproved = registration.status === "approved";
  const isRejected = registration.status === "rejected";
  const isCheckedIn = registration.attendanceStatus === "checked_in";

  useEffect(() => {
    if (!isApproved || !barcodeSvgRef.current) return;
    try {
      JsBarcode(barcodeSvgRef.current, registration.id, {
        format: "CODE128",
        lineColor: "#1C1917",
        background: "#FFFDF9",
        width: 2,
        height: 64,
        displayValue: true,
        font: "monospace",
        fontSize: 13,
        margin: 4,
      });
    } catch (err) {
      console.error("Barcode render error:", err);
    }
  }, [isApproved, registration.id]);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadCelebrationTicketPng(registration);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="overflow-hidden rounded-3xl border border-[#EADCD4] bg-[#F8EFEA] shadow-sm transition hover:shadow-md">
      <div
        className={`flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-xs font-semibold ${
          isApproved
            ? "bg-[#7A1C4B] text-[#FFFDF9]"
            : isRejected
            ? "bg-red-800 text-white"
            : "bg-[#EADCD4] text-[#1C1917]"
        }`}
      >
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4" />
          <span>KRISHNA EVENTS • {registration.eventCategory.toUpperCase()}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isApproved ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#2E6F40] px-3 py-1 text-white">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Confirmed Pass
            </span>
          ) : isRejected ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-white">
              <XCircle className="h-3.5 w-3.5" />
              Declined
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-amber-900">
              <Clock className="h-3.5 w-3.5" />
              Waiting for Confirmation
            </span>
          )}

          {isCheckedIn && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-[#2E6F40]">
              <UserCheck className="h-3.5 w-3.5" />
              Entry Checked In
            </span>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-12">
        <div className="p-5 sm:p-6 lg:col-span-8">
          <div className="flex flex-col gap-4 sm:flex-row">
            {registration.eventCoverUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={resolveMediaImageUrl(registration.eventCoverUrl)}
                alt={registration.eventTitle}
                referrerPolicy="no-referrer"
                onError={(e) =>
                  handleDriveImageError(e.currentTarget, registration.eventCoverUrl)
                }
                className="h-32 w-full shrink-0 rounded-2xl border border-[#EADCD4] object-cover sm:h-28 sm:w-36"
              />
            )}
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-2xl font-bold text-[#1C1917]">
                {registration.eventTitle}
              </h3>
              <div className="mt-2 space-y-1 text-xs font-medium text-[#57534E]">
                <p className="flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5 text-[#7A1C4B]" />
                  {formatEventDate(registration.eventDate)} • {registration.eventTime}
                </p>
                <p className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#2E6F40]" />
                  {registration.eventVenue}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl border border-[#EADCD4] bg-[#FFFDF9] p-4 text-xs sm:grid-cols-3">
            <div>
              <span className="text-[#57534E]">Pass Number</span>
              <p className="mt-0.5 font-bold text-[#7A1C4B]">{registration.id}</p>
            </div>
            <div>
              <span className="text-[#57534E]">Guest Name</span>
              <p className="mt-0.5 font-bold text-[#1C1917]">{registration.candidateName}</p>
            </div>
            <div>
              <span className="text-[#57534E]">Seats &amp; Entry</span>
              <p className="mt-0.5 font-bold text-[#1C1917]">
                {registration.seats} Seat{registration.seats > 1 ? "s" : ""} •{" "}
                {formatINR(registration.amountPaid)}
              </p>
            </div>
          </div>

          {registration.transactionId && (
            <p className="mt-3 text-xs text-[#57534E]">
              Transaction Reference:{" "}
              <span className="font-semibold text-[#1C1917]">
                {registration.transactionId}
              </span>
            </p>
          )}

          {isCheckedIn && registration.checkedInAt && (
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#2E6F40]/30 bg-[#2E6F40]/10 px-3.5 py-2 text-xs font-semibold text-[#2E6F40]">
              <UserCheck className="h-4 w-4" />
              Checked in at {formatDateTime(registration.checkedInAt)}
            </div>
          )}

          {isRejected && registration.rejectionReason && (
            <div className="mt-3 rounded-xl bg-red-50 px-3.5 py-2 text-xs text-red-700">
              Note: {registration.rejectionReason}
            </div>
          )}
        </div>

        <div className="flex flex-col items-center justify-center border-t border-dashed border-[#EADCD4] bg-[#FFFDF9] p-6 lg:col-span-4 lg:border-l lg:border-t-0">
          {isApproved ? (
            <>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#7A1C4B]">
                <ScanLine className="h-3.5 w-3.5" />
                Venue Entry Barcode
              </span>
              <div className="mt-3 rounded-2xl border border-[#EADCD4] bg-[#FFFDF9] px-3 py-2">
                <svg ref={barcodeSvgRef} className="max-w-full" />
              </div>
              <button
                type="button"
                onClick={handleDownload}
                disabled={downloading}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#7A1C4B] px-5 py-3 text-xs font-semibold text-white shadow-sm transition hover:bg-[#5E1439] disabled:opacity-60 cursor-pointer"
              >
                {downloading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                Download Mobile Pass
              </button>
            </>
          ) : (
            <div className="text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F8EFEA] text-[#7A1C4B]">
                <Clock className="h-6 w-6" />
              </div>
              <p className="font-display mt-3 text-base font-bold text-[#1C1917]">
                {isRejected ? "Pass Not Issued" : "Pass Unlocks Soon"}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#57534E]">
                {isRejected
                  ? "Please reach out to Kajal Vishwakarma at +91 94796 27275 for help."
                  : "Once your payment is confirmed by the organizer, your downloadable mobile pass will appear right here."}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
