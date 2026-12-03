"use client";

import React, { useEffect, useState } from "react";
import { listMediaItems } from "@/lib/firebase/db";
import { MediaGallerySection } from "@/components/gallery/MediaGallerySection";
import { GallerySectionShimmer } from "@/components/ui/ShimmerSkeletons";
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
    return <GallerySectionShimmer compact={false} />;
  }

  return <MediaGallerySection media={media} compact={false} />;
}
