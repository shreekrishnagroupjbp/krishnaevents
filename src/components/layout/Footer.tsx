import Link from "next/link";
import { Heart, MapPin, Phone, Sparkles, User } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-[#EADCD4] bg-[#F8EFEA]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 overflow-hidden rounded-xl border border-[#EADCD4] bg-[#FFFDF9]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logo/logo.png"
                  alt="Krishna Events Logo"
                  className="h-full w-full object-cover"
                />
              </div>
              <span className="font-display text-xl font-bold text-[#1C1917]">
                Krishna Events
              </span>
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#57534E]">
              Warm, thoughtfully curated social gatherings in Jabalpur—from sunlit garden
              picnics and ladies&apos; kitty soirées to festive family celebrations.
            </p>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#7A1C4B]">
              Explore
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#57534E]">
              <li>
                <Link href="/#events" className="hover:text-[#7A1C4B]">
                  Upcoming Events
                </Link>
              </li>
              <li>
                <Link href="/gallery" className="hover:text-[#7A1C4B]">
                  Photo &amp; Video Gallery
                </Link>
              </li>
              <li>
                <Link href="/my-tickets" className="hover:text-[#7A1C4B]">
                  My Bookings &amp; Passes
                </Link>
              </li>
              <li>
                <Link href="/profile" className="hover:text-[#7A1C4B]">
                  Member Profile
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#7A1C4B]">
              Organizer Contact
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-[#57534E]">
              <li className="flex items-center gap-2 font-semibold text-[#1C1917]">
                <User className="h-4 w-4 text-[#7A1C4B]" />
                Kajal Vishwakarma
              </li>
              <li>
                <a
                  href="tel:+919479627275"
                  className="flex items-center gap-2 hover:text-[#7A1C4B]"
                >
                  <Phone className="h-4 w-4 text-[#7A1C4B]" />
                  +91 94796 27275
                </a>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#2E6F40]" />
                Jabalpur, Madhya Pradesh
              </li>
              <li>
                <a
                  href="https://wa.me/919479627275"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#2E6F40] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:opacity-95"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Chat on WhatsApp
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-[#EADCD4] pt-6 text-xs text-[#57534E] sm:flex-row">
          <p>© {new Date().getFullYear()} Krishna Events, Jabalpur. All rights reserved.</p>
          <p className="inline-flex items-center gap-1">
            Crafted with <Heart className="h-3.5 w-3.5 fill-[#7A1C4B] text-[#7A1C4B]" /> for joyful gatherings
          </p>
        </div>
      </div>
    </footer>
  );
}
