"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Sparkles,
  Ticket,
  UserCircle2,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import type { DietaryPreference, UserProfile } from "@/types";

export default function ProfilePage() {
  const { user, loading, signInWithGoogle, saveProfile } = useAuth();

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-[#7A1C4B]" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <div className="rounded-3xl border border-[#EADCD4] bg-[#F8EFEA] p-10 text-center">
          <UserCircle2 className="mx-auto h-12 w-12 text-[#7A1C4B]" />
          <h1 className="font-display mt-4 text-3xl font-bold text-[#1C1917]">
            Member Profile
          </h1>
          <p className="mt-2 text-sm text-[#57534E]">
            Sign in with Google to save your member details for fast and easy event
            bookings.
          </p>
          <button
            type="button"
            onClick={signInWithGoogle}
            className="mt-6 rounded-full bg-[#7A1C4B] px-7 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#5E1439] cursor-pointer"
          >
            Sign in with Google
          </button>
        </div>
      </div>
    );
  }

  return <ProfileForm key={user.uid} user={user} saveProfile={saveProfile} />;
}

function ProfileForm({
  user,
  saveProfile,
}: {
  user: UserProfile;
  saveProfile: (updates: Partial<UserProfile>) => Promise<UserProfile>;
}) {
  const [displayName, setDisplayName] = useState(user.displayName || "");
  const [phone, setPhone] = useState(user.phone || "");
  const [whatsappNumber, setWhatsappNumber] = useState(
    user.whatsappNumber || user.phone || ""
  );
  const [city, setCity] = useState(user.city || "");
  const [bioOrGroup, setBioOrGroup] = useState(user.bioOrGroup || "");
  const [dietaryPreference, setDietaryPreference] = useState<DietaryPreference>(
    user.dietaryPreference || "Pure Veg"
  );
  const [emergencyContact, setEmergencyContact] = useState(user.emergencyContact || "");
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedBanner(false);
    try {
      await saveProfile({
        displayName: displayName.trim(),
        phone: phone.trim(),
        whatsappNumber: whatsappNumber.trim() || phone.trim(),
        city: city.trim(),
        bioOrGroup: bioOrGroup.trim(),
        dietaryPreference,
        emergencyContact: emergencyContact.trim(),
        profileCompleted: Boolean(displayName.trim() && phone.trim() && city.trim()),
      });
      setSavedBanner(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="rounded-3xl border border-[#EADCD4] bg-[#F8EFEA] p-6 sm:p-10">
        <div className="flex flex-col gap-4 border-b border-[#EADCD4] pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            {user.photoURL ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.photoURL}
                alt={user.displayName}
                className="h-16 w-16 rounded-2xl border border-[#EADCD4] object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#7A1C4B] font-display text-2xl font-bold text-white">
                {user.displayName.charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <h1 className="font-display text-2xl font-bold text-[#1C1917] sm:text-3xl">
                {user.displayName}
              </h1>
              <p className="text-sm text-[#57534E]">{user.email}</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-xs font-semibold ${
                    user.profileCompleted
                      ? "bg-[#2E6F40] text-white"
                      : "bg-amber-200 text-amber-900"
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {user.profileCompleted ? "Profile Complete" : "Profile Incomplete"}
                </span>
              </div>
            </div>
          </div>

          <Link
            href="/my-tickets"
            className="inline-flex items-center gap-2 self-start rounded-full border border-[#EADCD4] bg-white px-4 py-2 text-xs font-semibold text-[#7A1C4B] hover:border-[#7A1C4B]"
          >
            <Ticket className="h-3.5 w-3.5" />
            My Passes
          </Link>
        </div>

        {savedBanner && (
          <div className="mt-6 flex items-center gap-2.5 rounded-2xl border border-[#2E6F40]/30 bg-[#2E6F40]/10 px-4 py-3 text-sm font-semibold text-[#2E6F40]">
            <CheckCircle2 className="h-5 w-5" />
            Your profile has been updated!
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1C1917]">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-xl border border-[#EADCD4] bg-white px-4 py-2.5 text-sm focus:border-[#7A1C4B] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1C1917]">
                Primary Mobile Number *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 94796 27275"
                className="w-full rounded-xl border border-[#EADCD4] bg-white px-4 py-2.5 text-sm focus:border-[#7A1C4B] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1C1917]">
                WhatsApp Number
              </label>
              <input
                type="tel"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="+91 94796 27275"
                className="w-full rounded-xl border border-[#EADCD4] bg-white px-4 py-2.5 text-sm focus:border-[#7A1C4B] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1C1917]">
                City *
              </label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Jabalpur"
                className="w-full rounded-xl border border-[#EADCD4] bg-white px-4 py-2.5 text-sm focus:border-[#7A1C4B] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1C1917]">
                Kitty Circle / Group Name
              </label>
              <input
                type="text"
                value={bioOrGroup}
                onChange={(e) => setBioOrGroup(e.target.value)}
                placeholder="e.g. Lotus Ladies Circle"
                className="w-full rounded-xl border border-[#EADCD4] bg-white px-4 py-2.5 text-sm focus:border-[#7A1C4B] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1C1917]">
                Food Preference
              </label>
              <select
                value={dietaryPreference}
                onChange={(e) => setDietaryPreference(e.target.value as DietaryPreference)}
                className="w-full rounded-xl border border-[#EADCD4] bg-white px-4 py-2.5 text-sm focus:border-[#7A1C4B] focus:outline-none"
              >
                <option value="Pure Veg">Pure Veg</option>
                <option value="Jain">Jain</option>
                <option value="Veg & Non-Veg">Veg &amp; Non-Veg</option>
                <option value="No Preference">No Preference</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#1C1917]">
              Emergency Contact (Optional)
            </label>
            <input
              type="text"
              value={emergencyContact}
              onChange={(e) => setEmergencyContact(e.target.value)}
              placeholder="Name & phone number"
              className="w-full rounded-xl border border-[#EADCD4] bg-white px-4 py-2.5 text-sm focus:border-[#7A1C4B] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <p className="flex items-center gap-1.5 text-xs text-[#57534E]">
              <Sparkles className="h-3.5 w-3.5 text-[#7A1C4B]" />
              Saved securely for instant check-in at all Krishna Events.
            </p>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-full bg-[#7A1C4B] px-7 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#5E1439] disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
