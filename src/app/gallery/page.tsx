"use client";

import React, { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { listMediaItems } from "@/lib/firebase/db";
import { MediaGallerySection } from "@/components/gallery/MediaGallerySection";
import type { MediaItem } from "@/types";

export default function GalleryPage() {
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    listMediaItems()
      .then((items) => {
        if (active) setMedia(items);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-[#7A1C4B]" />
        <p className="mt-3 text-sm text-[#57534E]">Loading celebration memories...</p>
      </div>
    );
  }

  return <MediaGallerySection media={media} compact={false} />;
}
