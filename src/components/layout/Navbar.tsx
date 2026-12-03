"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarHeart,
  Images,
  LogOut,
  Menu,
  Ticket,
  UserCircle2,
  X,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";

export function Navbar() {
  const pathname = usePathname();
  const { user, loading, signInWithGoogle, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { href: "/", label: "Events", icon: CalendarHeart },
    { href: "/gallery", label: "Gallery", icon: Images },
    { href: "/my-tickets", label: "My Passes", icon: Ticket },
    { href: "/profile", label: "Profile", icon: UserCircle2 },
  ];

  const isActive = (href: string) =>
    href === "/"
      ? pathname === "/" || pathname.startsWith("/events")
      : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-40 border-b border-[#EADCD4] bg-[#FFFDF9]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand with public/logo/logo.png */}
        <Link href="/" className="group flex items-center gap-3">
          <div className="h-11 w-11 overflow-hidden rounded-xl border border-[#EADCD4] bg-[#FFFDF9] shadow-sm transition-transform duration-300 group-hover:scale-105">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo/logo.png"
              alt="Krishna Events Logo"
              className="h-full w-full object-cover"
            />
          </div>
          <div>
            <span className="font-display block text-xl font-bold tracking-tight text-[#1C1917]">
              Krishna Events
            </span>
            <span className="block text-[11px] font-medium uppercase tracking-wider text-[#7A1C4B]">
              Jabalpur • Gather &amp; Celebrate
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1.5 md:flex">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all duration-200 ${
                  active
                    ? "bg-[#7A1C4B] text-[#FFFDF9] shadow-sm"
                    : "text-[#1C1917] hover:bg-[#F8EFEA] hover:text-[#7A1C4B]"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
                {item.href === "/profile" && user && !user.profileCompleted && (
                  <span
                    title="Complete your profile"
                    className="h-2 w-2 rounded-full bg-amber-400"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Auth Action */}
        <div className="hidden items-center gap-3 md:flex">
          {loading ? (
            <div className="h-9 w-28 animate-pulse rounded-full bg-[#F8EFEA]" />
          ) : user ? (
            <div className="flex items-center gap-2.5">
              <Link
                href="/profile"
                className="flex items-center gap-2 rounded-full border border-[#EADCD4] bg-[#F8EFEA] py-1 pl-1.5 pr-3.5 text-sm font-medium text-[#1C1917] transition hover:border-[#7A1C4B]/40"
              >
                {user.photoURL ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.photoURL}
                    alt={user.displayName}
                    className="h-7 w-7 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#7A1C4B] text-xs font-bold text-white">
                    {user.displayName.charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="max-w-[140px] truncate">{user.displayName}</span>
              </Link>
              <button
                type="button"
                onClick={signOut}
                title="Sign out"
                className="rounded-full border border-[#EADCD4] p-2 text-[#57534E] transition hover:bg-[#F8EFEA] hover:text-[#7A1C4B] cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={signInWithGoogle}
              className="inline-flex items-center gap-2 rounded-full bg-[#7A1C4B] px-5 py-2.5 text-sm font-semibold text-[#FFFDF9] shadow-sm transition hover:bg-[#5E1439] cursor-pointer"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
                />
              </svg>
              Sign in with Google
            </button>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex items-center justify-center rounded-xl border border-[#EADCD4] p-2 text-[#1C1917] md:hidden"
          aria-label="Toggle navigation"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#EADCD4] bg-[#FFFDF9] px-4 pb-5 pt-3 md:hidden">
          <div className="flex flex-col gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                    active
                      ? "bg-[#7A1C4B] text-[#FFFDF9]"
                      : "text-[#1C1917] hover:bg-[#F8EFEA]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
            <div className="mt-2 border-t border-[#EADCD4] pt-3">
              {user ? (
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-[#1C1917]">
                    {user.displayName}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      signOut();
                      setMobileOpen(false);
                    }}
                    className="rounded-full border border-[#EADCD4] px-3.5 py-1.5 text-xs font-semibold text-[#7A1C4B]"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    signInWithGoogle();
                    setMobileOpen(false);
                  }}
                  className="w-full rounded-full bg-[#7A1C4B] py-2.5 text-sm font-semibold text-[#FFFDF9]"
                >
                  Sign in with Google
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
