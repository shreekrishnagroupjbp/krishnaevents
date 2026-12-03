import React from "react";

interface BrandLogoProps {
  /** Additional size or spacing classes for the outer badge container. */
  className?: string;
}

/**
 * Displays the Krishna Events brand emblem with balanced framing and contrast
 * so fine gold and peacock-feather details remain crisp at small sizes.
 */
export function BrandLogo({ className = "h-12 w-12" }: BrandLogoProps) {
  return (
    <div
      className={`overflow-hidden rounded-xl border border-[#C89B3C]/45 bg-white shadow-sm ring-1 ring-[#7A1C4B]/10 ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo/logo.png"
        alt="Krishna Events Logo"
        className="h-full w-full -translate-x-[3%] translate-y-[4.5%] scale-[1.12] object-contain contrast-[1.06] saturate-[1.08] drop-shadow-[0_1px_1px_rgba(94,20,57,0.14)]"
      />
    </div>
  );
}
