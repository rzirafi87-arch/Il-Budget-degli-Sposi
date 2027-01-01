"use client";

import { resolveCarouselLanguage } from "@/components/ImageCarousel";
import { useLocale } from "next-intl";
import { useEffect, useState } from "react";

type Gallery = {
  photos: Array<{ id: string; caption: string | null; url: string }>;
  videos: Array<{ id: string; caption: string | null; embedUrl: string }>;
};

const TITLE = { it: "Foto e video", en: "Photos and videos", es: "Fotos y vídeos" } as const;

/** Galleria pubblica di una scheda con abbonamento attivo. Senza contenuti non mostra nulla. */
export default function PublicGallery({ entityType, id }: { entityType: "supplier" | "location" | "church"; id: string }) {
  const title = TITLE[resolveCarouselLanguage(useLocale())];
  const [gallery, setGallery] = useState<Gallery | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/catalog/gallery?entity_type=${entityType}&id=${encodeURIComponent(id)}`)
      .then((response) => (response.ok ? response.json() : null))
      .then((body: Gallery | null) => { if (active && body) setGallery(body); })
      .catch(() => undefined);
    return () => { active = false; };
  }, [entityType, id]);

  if (!gallery || (!gallery.photos.length && !gallery.videos.length)) return null;
  return (
    <section aria-label={title} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-semibold">{title}</h2>
      {gallery.photos.length ? (
        <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {gallery.photos.map((photo) => (
            <li key={photo.id} className="overflow-hidden rounded-lg border border-gray-100">
              <a href={photo.url} target="_blank" rel="noopener noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo.url} alt={photo.caption || title} loading="lazy" className="aspect-[4/3] w-full object-cover" />
              </a>
              {photo.caption ? <p className="truncate px-2 py-1 text-xs text-gray-600">{photo.caption}</p> : null}
            </li>
          ))}
        </ul>
      ) : null}
      {gallery.videos.length ? (
        <ul className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {gallery.videos.map((video) => (
            <li key={video.id}>
              <div className="aspect-video overflow-hidden rounded-lg bg-black">
                <iframe
                  src={video.embedUrl}
                  title={video.caption || title}
                  loading="lazy"
                  allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  referrerPolicy="strict-origin-when-cross-origin"
                  sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
                  className="h-full w-full"
                />
              </div>
              {video.caption ? <p className="mt-1 text-xs text-gray-600">{video.caption}</p> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
