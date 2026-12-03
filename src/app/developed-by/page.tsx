import type { Metadata } from "next";
import { ArrowUpRight, Building2, Code2, Globe, Layers, ShieldCheck, Sparkles } from "lucide-react";

export const metadata: Metadata = {
  title: "Developed by Softmax (softmax.in)",
  description:
    "Krishna Events digital platform is designed and engineered by Softmax (softmax.in). Explore Softmax services and client portal at clients.softmax.in.",
  keywords: [
    "softmax.in",
    "clients.softmax.in",
    "Softmax",
    "Krishna Events developer",
    "web development",
    "digital solutions",
  ],
  openGraph: {
    title: "Developed by Softmax | Krishna Events",
    description:
      "Designed and engineered by Softmax (softmax.in). Visit softmax.in or clients.softmax.in.",
  },
};

export default function DevelopedByPage() {
  return (
    <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="overflow-hidden rounded-3xl border border-[#EADCD4] bg-[#F8EFEA] shadow-sm">
        {/* Top Accent Banner */}
        <div className="bg-gradient-to-r from-[#7A1C4B] via-[#5E1439] to-[#7A1C4B] px-6 py-10 text-[#FFFDF9] sm:px-10">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5D68E]/40 bg-[#FFFDF9]/12 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#F5D68E]">
            <Code2 className="h-3.5 w-3.5" />
            Technology &amp; Engineering Partner
          </span>

          <h1 className="font-display mt-4 text-3xl font-bold tracking-tight sm:text-4xl lg:text-[2.65rem]">
            Developed by{" "}
            <span className="italic text-[#F5D68E]">Softmax</span>
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#F8EFEA]/90 sm:text-base">
            The <strong className="font-semibold text-white">Krishna Events</strong> web
            experience—featuring live event discovery, UPI booking verification, digital
            QR/barcode entry passes, media gallery, and Krishna AI assistance—is crafted and
            maintained by <strong className="font-semibold text-white">softmax.in</strong>.
          </p>

          {/* Primary Action Buttons */}
          <div className="mt-7 flex flex-wrap items-center gap-3.5">
            <a
              href="https://softmax.in"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#FFFDF9] px-6 py-3 text-sm font-bold text-[#7A1C4B] shadow-md transition hover:-translate-y-0.5 hover:bg-[#F5D68E] hover:text-[#1C1917]"
            >
              <Globe className="h-4 w-4" />
              Visit softmax.in
              <ArrowUpRight className="h-4 w-4" />
            </a>

            <a
              href="https://clients.softmax.in"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-[#F5D68E]/60 bg-[#2E6F40] px-6 py-3 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-[#245932]"
            >
              <Building2 className="h-4 w-4 text-[#F5D68E]" />
              Visit clients.softmax.in
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </div>

        {/* Highlights Grid */}
        <div className="grid gap-5 bg-[#FFFDF9] p-6 sm:grid-cols-3 sm:p-10">
          <div className="rounded-2xl border border-[#EADCD4] bg-[#F8EFEA]/65 p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7A1C4B]/10 text-[#7A1C4B]">
              <Layers className="h-5 w-5" />
            </div>
            <h2 className="font-display mt-3 text-lg font-bold text-[#1C1917]">
              Custom Web Platforms
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">
              Fast, responsive Next.js &amp; cloud architectures tailored for events,
              bookings, and community brands.
            </p>
          </div>

          <div className="rounded-2xl border border-[#EADCD4] bg-[#F8EFEA]/65 p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2E6F40]/12 text-[#2E6F40]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h2 className="font-display mt-3 text-lg font-bold text-[#1C1917]">
              Automated Passes &amp; Ops
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">
              End-to-end digital ticketing, QR verification, email notifications, and
              cloud media workflows.
            </p>
          </div>

          <div className="rounded-2xl border border-[#EADCD4] bg-[#F8EFEA]/65 p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C89B3C]/18 text-[#7A1C4B]">
              <Sparkles className="h-5 w-5" />
            </div>
            <h2 className="font-display mt-3 text-lg font-bold text-[#1C1917]">
              Client Portal &amp; Support
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">
              Dedicated project tracking and client access via{" "}
              <a
                href="https://clients.softmax.in"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#7A1C4B] underline underline-offset-2"
              >
                clients.softmax.in
              </a>
              .
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
