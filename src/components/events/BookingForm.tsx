"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  CreditCard,
  Loader2,
  QrCode,
  ShieldCheck,
  Sparkles,
  Ticket,
  UserCheck,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import {
  createRegistration,
  getGlobalAppSettings,
  type GlobalAppSettings,
} from "@/lib/firebase/db";
import { formatINR } from "@/lib/format";
import { handleDriveImageError, resolveMediaImageUrl } from "@/lib/drive-url";
import type { DietaryPreference, EventItem, Registration } from "@/types";

export function BookingForm({
  event,
  onBooked,
}: {
  event: EventItem;
  onBooked?: (reg: Registration) => void;
}) {
  const { user, signInWithGoogle, saveProfile } = useAuth();

  const availableSeats = Math.max(0, event.capacity - event.bookedSeats);
  const maxBookable = Math.min(8, Math.max(1, availableSeats));

  const [seats, setSeats] = useState<number>(1);
  const [guestNamesText, setGuestNamesText] = useState<string>(() => user?.displayName || "");
  const [specialRequests, setSpecialRequests] = useState<string>("");
  const [transactionId, setTransactionId] = useState<string>("");

  const [profilePhone, setProfilePhone] = useState(() => user?.phone || "");
  const [profileCity, setProfileCity] = useState(() => user?.city || "");
  const [profileGroup, setProfileGroup] = useState(() => user?.bioOrGroup || "");
  const [profileDiet, setProfileDiet] = useState<DietaryPreference>(
    () => user?.dietaryPreference || "Pure Veg"
  );
  const [savingProfile, setSavingProfile] = useState(false);

  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdReg, setCreatedReg] = useState<Registration | null>(null);
  const [globalSettings, setGlobalSettings] = useState<GlobalAppSettings>({});

  useEffect(() => {
    let active = true;
    getGlobalAppSettings().then((settings) => {
      if (active) setGlobalSettings(settings);
    });
    return () => {
      active = false;
    };
  }, []);

  const totalAmount = event.price * seats;

  // Prefer global App Settings (configured from mobile app) unless overridden by a custom event UPI when override is off
  const globalUpiId = globalSettings.defaultUpiId?.trim() || "";
  const globalUpiName = globalSettings.defaultUpiName?.trim() || "";
  const envUpiId = process.env.NEXT_PUBLIC_DEFAULT_UPI_ID?.trim() || "";
  const eventUpiId = event.upiId?.trim() || "";

  const upiId =
    globalUpiId && (globalSettings.overrideEventUpi !== false || !eventUpiId || eventUpiId === "krishnaevents@upi")
      ? globalUpiId
      : envUpiId && (!eventUpiId || eventUpiId === "krishnaevents@upi")
        ? envUpiId
        : eventUpiId || globalUpiId || envUpiId;

  const upiName =
    globalUpiName ||
    process.env.NEXT_PUBLIC_DEFAULT_UPI_NAME?.trim() ||
    event.upiName?.trim() ||
    "Krishna Events";

  const upiUri = useMemo(() => {
    if (event.price <= 0 || !upiId) return "";
    const params = new URLSearchParams({
      pa: upiId,
      pn: upiName,
      am: String(totalAmount),
      cu: "INR",
      tn: `${event.title.slice(0, 28)} (${seats} seat${seats > 1 ? "s" : ""})`,
    });
    return `upi://pay?${params.toString()}`;
  }, [event.price, event.title, seats, totalAmount, upiId, upiName]);

  useEffect(() => {
    if (!upiUri || event.paymentQrImageUrl) return;
    let active = true;
    QRCode.toDataURL(upiUri, {
      width: 260,
      margin: 2,
      color: {
        dark: "#1C1917",
        light: "#FFFDF9",
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [upiUri, event.paymentQrImageUrl]);

  const handleCopyUpi = async () => {
    if (upiId && typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(upiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    }
  };

  const handleCompleteInlineProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profilePhone.trim() || !profileCity.trim()) {
      setError("Please enter your mobile number and city to continue.");
      return;
    }
    setSavingProfile(true);
    setError(null);
    try {
      await saveProfile({
        phone: profilePhone.trim(),
        whatsappNumber: profilePhone.trim(),
        city: profileCity.trim(),
        bioOrGroup: profileGroup.trim(),
        dietaryPreference: profileDiet,
        profileCompleted: true,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);

    if (availableSeats <= 0) {
      setError("This gathering is currently full.");
      return;
    }
    if (event.price > 0 && transactionId.trim().length < 6) {
      setError("Please enter your Transaction ID after paying via QR.");
      return;
    }

    setSubmitting(true);
    try {
      const guests = guestNamesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const reg = await createRegistration({
        event,
        user,
        seats,
        guestNames: guests.length > 0 ? guests : [user.displayName],
        specialRequests: specialRequests.trim(),
        transactionId: event.price > 0 ? transactionId.trim() : undefined,
      });

      fetch("/api/notifications/event-registered", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          registrationId: reg.id,
          siteUrl: typeof window !== "undefined" ? window.location.origin : undefined,
          registration: reg,
        }),
      }).catch(() => {});

      setCreatedReg(reg);
      onBooked?.(reg);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Booking could not be completed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (createdReg) {
    const isApproved = createdReg.status === "approved";
    return (
      <div className="animate-fade-up rounded-3xl border border-[#2E6F40]/30 bg-[#F8EFEA] p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#2E6F40] text-white">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <span className="inline-block rounded-full bg-[#2E6F40]/15 px-3 py-0.5 text-xs font-bold text-[#2E6F40]">
              {isApproved ? "Pass Confirmed" : "Confirmation Pending"}
            </span>
            <h3 className="font-display mt-1.5 text-xl font-bold text-[#1C1917]">
              {isApproved
                ? "Your Spot is Confirmed!"
                : "Booking Submitted Successfully"}
            </h3>
            <p className="mt-1 text-sm text-[#57534E]">
              Pass Number: <strong className="text-[#7A1C4B]">{createdReg.id}</strong>
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-2 rounded-2xl border border-[#EADCD4] bg-[#FFFDF9] p-4 text-xs text-[#57534E]">
          <div className="flex justify-between">
            <span>Guest Name:</span>
            <span className="font-semibold text-[#1C1917]">{createdReg.candidateName}</span>
          </div>
          <div className="flex justify-between">
            <span>Seats Reserved:</span>
            <span className="font-semibold text-[#1C1917]">{createdReg.seats}</span>
          </div>
          {createdReg.transactionId && (
            <div className="flex justify-between">
              <span>Transaction ID:</span>
              <span className="font-semibold text-[#1C1917]">
                {createdReg.transactionId}
              </span>
            </div>
          )}
        </div>

        <p className="mt-4 text-xs leading-relaxed text-[#57534E]">
          {isApproved
            ? "Your celebration pass is ready to download from My Passes."
            : "Once Kajal Vishwakarma verifies your payment, your downloadable celebration pass will unlock automatically in My Passes."}
        </p>

        <div className="mt-5">
          <Link
            href="/my-tickets"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#7A1C4B] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#5E1439]"
          >
            <Ticket className="h-4 w-4" />
            {isApproved ? "Download Celebration Pass" : "View in My Passes"}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-[#EADCD4] bg-[#F8EFEA] p-6 shadow-sm">
      <div className="flex items-center justify-between border-b border-[#EADCD4] pb-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#7A1C4B]">
            Reserve Your Spot
          </span>
          <h3 className="font-display text-2xl font-bold text-[#1C1917]">
            {event.price > 0 ? `${formatINR(event.price)} / Guest` : "Complimentary Pass"}
          </h3>
        </div>
        <span className="rounded-full bg-[#2E6F40]/15 px-3 py-1 text-xs font-semibold text-[#2E6F40]">
          {availableSeats} seats left
        </span>
      </div>

      {!user ? (
        <div className="mt-6 rounded-2xl border border-[#EADCD4] bg-[#FFFDF9] p-5 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-[#7A1C4B]" />
          <h4 className="font-display mt-3 text-lg font-bold text-[#1C1917]">
            Sign in with Google to Book
          </h4>
          <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">
            Sign in once to reserve seats and keep all your celebration passes safely in
            one place.
          </p>
          <button
            type="button"
            onClick={signInWithGoogle}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#7A1C4B] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#5E1439] cursor-pointer"
          >
            Sign in with Google
          </button>
        </div>
      ) : !user.profileCompleted ? (
        <form onSubmit={handleCompleteInlineProfile} className="mt-5 space-y-4">
          <div className="rounded-2xl border border-amber-300/70 bg-[#FFFDF9] p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#7A1C4B]">
              <UserCheck className="h-4 w-4" />
              Complete Your Member Details
            </div>
            <p className="mt-1 text-xs text-[#57534E]">
              Save your contact details once for quick event entry.
            </p>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl bg-red-50 p-3 text-xs text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1C1917]">
              Mobile / WhatsApp Number *
            </label>
            <input
              type="tel"
              required
              value={profilePhone}
              onChange={(e) => setProfilePhone(e.target.value)}
              placeholder="+91 94796 27275"
              className="w-full rounded-xl border border-[#EADCD4] bg-white px-3.5 py-2.5 text-sm focus:border-[#7A1C4B] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1C1917]">
                City *
              </label>
              <input
                type="text"
                required
                value={profileCity}
                onChange={(e) => setProfileCity(e.target.value)}
                placeholder="Jabalpur"
                className="w-full rounded-xl border border-[#EADCD4] bg-white px-3.5 py-2.5 text-sm focus:border-[#7A1C4B] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1C1917]">
                Food Preference
              </label>
              <select
                value={profileDiet}
                onChange={(e) => setProfileDiet(e.target.value as DietaryPreference)}
                className="w-full rounded-xl border border-[#EADCD4] bg-white px-3 py-2.5 text-sm focus:border-[#7A1C4B] focus:outline-none"
              >
                <option value="Pure Veg">Pure Veg</option>
                <option value="Jain">Jain</option>
                <option value="Veg & Non-Veg">Veg &amp; Non-Veg</option>
                <option value="No Preference">No Preference</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1C1917]">
              Kitty Circle / Group Name (Optional)
            </label>
            <input
              type="text"
              value={profileGroup}
              onChange={(e) => setProfileGroup(e.target.value)}
              placeholder="e.g. Lotus Ladies Circle"
              className="w-full rounded-xl border border-[#EADCD4] bg-white px-3.5 py-2.5 text-sm focus:border-[#7A1C4B] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#7A1C4B] py-3 text-sm font-semibold text-white transition hover:bg-[#5E1439] disabled:opacity-60 cursor-pointer"
          >
            {savingProfile && <Loader2 className="h-4 w-4 animate-spin" />}
            Save &amp; Continue Booking
          </button>
        </form>
      ) : (
        <form onSubmit={handleBookingSubmit} className="mt-5 space-y-4">
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-between rounded-2xl border border-[#EADCD4] bg-[#FFFDF9] px-3.5 py-2.5 text-xs">
            <div>
              <span className="text-[#57534E]">Booking as </span>
              <strong className="text-[#1C1917]">{user.displayName}</strong>
              <span className="block text-[11px] text-[#57534E]">
                {user.phone} • {user.city}
              </span>
            </div>
            <Link href="/profile" className="font-semibold text-[#7A1C4B] hover:underline">
              Edit Profile
            </Link>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#1C1917]">
              Number of Seats / Passes
            </label>
            <div className="flex items-center justify-between rounded-xl border border-[#EADCD4] bg-white p-1.5">
              {[1, 2, 3, 4].map((num) => (
                <button
                  key={num}
                  type="button"
                  disabled={num > maxBookable}
                  onClick={() => setSeats(num)}
                  className={`flex-1 rounded-lg py-2 text-sm font-semibold transition cursor-pointer disabled:opacity-40 ${
                    seats === num
                      ? "bg-[#7A1C4B] text-white"
                      : "text-[#1C1917] hover:bg-[#F8EFEA]"
                  }`}
                >
                  {num}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1C1917]">
              Guest Name(s) (comma separated)
            </label>
            <input
              type="text"
              value={guestNamesText}
              onChange={(e) => setGuestNamesText(e.target.value)}
              placeholder={`${user.displayName}, Guest Name`}
              className="w-full rounded-xl border border-[#EADCD4] bg-white px-3.5 py-2.5 text-sm focus:border-[#7A1C4B] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1C1917]">
              Food / Seating Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={specialRequests}
              onChange={(e) => setSpecialRequests(e.target.value)}
              placeholder="e.g. Jain meal for 1 guest..."
              className="w-full rounded-xl border border-[#EADCD4] bg-white px-3.5 py-2 text-sm focus:border-[#7A1C4B] focus:outline-none"
            />
          </div>

          {event.price > 0 && (
            <div className="rounded-2xl border border-[#EADCD4] bg-[#FFFDF9] p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold text-[#7A1C4B]">
                  <QrCode className="h-4 w-4" />
                  Scan &amp; Pay
                </div>
                <span className="text-sm font-bold text-[#1C1917]">
                  Total: {formatINR(totalAmount)}
                </span>
              </div>

              <div className="mt-3 flex flex-col items-center rounded-xl border border-[#EADCD4] bg-white p-4">
                {event.paymentQrImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={resolveMediaImageUrl(event.paymentQrImageUrl)}
                    alt="Payment QR Code"
                    referrerPolicy="no-referrer"
                    onError={(e) =>
                      handleDriveImageError(e.currentTarget, event.paymentQrImageUrl)
                    }
                    className="h-44 w-44 rounded-lg object-contain"
                  />
                ) : qrDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={qrDataUrl}
                    alt="Payment QR Code"
                    className="h-44 w-44 rounded-lg"
                  />
                ) : (
                  <div className="flex h-44 w-44 items-center justify-center text-xs text-[#57534E]">
                    Loading QR code...
                  </div>
                )}

                {upiId ? (
                  <div className="mt-2.5 flex items-center gap-2 rounded-full bg-[#F8EFEA] px-3.5 py-1.5 text-xs">
                    <span className="font-semibold text-[#1C1917]">{upiId}</span>
                    <button
                      type="button"
                      onClick={handleCopyUpi}
                      className="text-[#7A1C4B] hover:text-[#5E1439] cursor-pointer"
                      title="Copy payment ID"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-[#57534E]">
                    Payment ID will appear here once configured.
                  </p>
                )}

                {copiedUpi && (
                  <span className="mt-1 text-[11px] font-medium text-[#2E6F40]">
                    Payment ID copied!
                  </span>
                )}
              </div>

              <div className="mt-4">
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[#1C1917]">
                    <CreditCard className="h-3.5 w-3.5 text-[#7A1C4B]" />
                    Transaction ID *
                  </label>
                  <input
                    type="text"
                    required
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                    placeholder="Enter your Transaction ID"
                    className="w-full rounded-xl border border-[#EADCD4] bg-white px-3.5 py-2.5 text-sm focus:border-[#7A1C4B] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || availableSeats <= 0}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#7A1C4B] px-6 py-3.5 text-sm font-semibold text-[#FFFDF9] shadow-md transition hover:bg-[#5E1439] disabled:opacity-60 cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Submitting Booking...
              </>
            ) : event.price > 0 ? (
              <>
                <ShieldCheck className="h-4 w-4" />
                Submit Payment &amp; Book ({formatINR(totalAmount)})
              </>
            ) : (
              <>
                <Ticket className="h-4 w-4" />
                Confirm Free Registration
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
