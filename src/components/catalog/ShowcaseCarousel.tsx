"use client";

import ImageCarousel, { type CarouselSlideInfo } from "@/components/ImageCarousel";
import { useEffect, useState } from "react";
import { useEventPageImages } from "@/lib/useEventPageImages";

type Slide = { id: string; src: string; name: string; city: string | null; caption: string | null; href: string | null };
type Props = { page: string; fallbackImages: string[]; region?: string; province?: string; height?: string };

/** With fewer paid photos than this, the page's usual photos follow them. */
const MIN_SLIDES = 3;

/**
 * Carousel at the top of a catalog page. It shows, in turn, the photos of listings with an active paid
 * plan in the zone being searched (each one labelled "In evidenza"); with none it keeps the usual photos.
 */
export default function ShowcaseCarousel({ page, fallbackImages: pageImages, region = "", province = "", height = "280px" }: Props) {
  const { images: fallbackImages, alts: fallbackAlts } = useEventPageImages(page, pageImages);
  const [slides, setSlides] = useState<Slide[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams({ page });
      if (region.trim()) params.set("region", region.trim());
      if (province.trim()) params.set("province", province.trim());
      fetch(`/api/catalog/showcase?${params}`, { signal: controller.signal })
        .then((response) => (response.ok ? response.json() : { slides: [] }))
        .then((payload: { slides?: Slide[] }) => setSlides(Array.isArray(payload.slides) ? payload.slides : []))
        .catch(() => undefined);
    }, 400);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [page, region, province]);

  if (!slides.length) return <ImageCarousel key={fallbackImages.join("|")} images={fallbackImages} alts={fallbackAlts} height={height} />;
  const filler = slides.length < MIN_SLIDES ? fallbackImages.slice(0, MIN_SLIDES - slides.length) : [];
  const images = [...slides.map((slide) => slide.src), ...filler];
  const slideInfo: CarouselSlideInfo[] = [
    ...slides.map((slide) => ({ sponsored: true as const, name: slide.name, city: slide.city, caption: slide.caption, href: slide.href })),
    ...filler.map(() => null),
  ];
  const alts = fallbackAlts ? [...slides.map(() => ""), ...fallbackAlts.slice(0, filler.length)] : undefined;
  return <ImageCarousel key={images.join("|")} images={images} alts={alts} slideInfo={slideInfo} height={height} />;
}
