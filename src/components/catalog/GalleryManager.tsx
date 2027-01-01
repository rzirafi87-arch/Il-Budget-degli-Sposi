"use client";

import { resolveCarouselLanguage } from "@/components/ImageCarousel";
import { getBrowserClient } from "@/lib/supabaseBrowser";
import { useLocale } from "next-intl";
import { FormEvent, useCallback, useEffect, useState } from "react";

type Listing = {
  entity_type: string; id: string; name: string; tier: string | null;
  limits: { photos: number; videos: number };
  photos: Array<{ id: string; caption: string | null; url: string }>;
  videos: Array<{ id: string; caption: string | null; provider: string | null; video_id: string | null }>;
};

const COPY = {
  it: {
    title: "Galleria foto e video della tua attività",
    intro: "Mostra il tuo lavoro nella tua pagina pubblica. Base: 5 foto e 1 video. Premium: 10 foto e 3 video. Premium Plus: 40 foto e 10 video.",
    noPlan: "Serve un abbonamento attivo per pubblicare foto e video nella tua pagina.",
    photos: "Foto", videos: "Video", used: "usate", caption: "Didascalia (facoltativa)",
    addPhoto: "Carica foto", addVideo: "Aggiungi video", videoPlaceholder: "Link YouTube o Vimeo",
    videoHint: "Carica il video su YouTube o Vimeo e incolla qui il link.",
    remove: "Togli", busy: "Attendi…", watch: "Guarda",
    rule: "Usa solo foto e video tuoi o di cui hai i diritti; niente volti riconoscibili senza consenso.",
    errors: { PHOTO_TOO_LARGE: "La foto supera 5 MB.", PHOTO_TYPE_NOT_ALLOWED: "Usa una foto JPG, PNG o WEBP.", VIDEO_LINK_NOT_ALLOWED: "Incolla un link di YouTube o Vimeo.", GALLERY_LIMIT_REACHED: "Hai raggiunto il limite del tuo piano.", PAID_PLAN_REQUIRED: "Serve un abbonamento attivo.", default: "Operazione non riuscita, riprova." },
  },
  en: {
    title: "Photo and video gallery of your business",
    intro: "Show your work on your public page. Base: 5 photos and 1 video. Premium: 10 photos and 3 videos. Premium Plus: 40 photos and 10 videos.",
    noPlan: "An active plan is needed to publish photos and videos on your page.",
    photos: "Photos", videos: "Videos", used: "used", caption: "Caption (optional)",
    addPhoto: "Upload photo", addVideo: "Add video", videoPlaceholder: "YouTube or Vimeo link",
    videoHint: "Upload the video to YouTube or Vimeo and paste the link here.",
    remove: "Remove", busy: "Please wait…", watch: "Watch",
    rule: "Only use photos and videos you own or have rights to; no recognisable faces without consent.",
    errors: { PHOTO_TOO_LARGE: "The photo is over 5 MB.", PHOTO_TYPE_NOT_ALLOWED: "Use a JPG, PNG or WEBP photo.", VIDEO_LINK_NOT_ALLOWED: "Paste a YouTube or Vimeo link.", GALLERY_LIMIT_REACHED: "You have reached your plan's limit.", PAID_PLAN_REQUIRED: "An active plan is needed.", default: "Something went wrong, try again." },
  },
  es: {
    title: "Galería de fotos y vídeos de tu negocio",
    intro: "Muestra tu trabajo en tu página pública. Base: 5 fotos y 1 vídeo. Premium: 10 fotos y 3 vídeos. Premium Plus: 40 fotos y 10 vídeos.",
    noPlan: "Necesitas un plan activo para publicar fotos y vídeos en tu página.",
    photos: "Fotos", videos: "Vídeos", used: "usados", caption: "Pie de foto (opcional)",
    addPhoto: "Subir foto", addVideo: "Añadir vídeo", videoPlaceholder: "Enlace de YouTube o Vimeo",
    videoHint: "Sube el vídeo a YouTube o Vimeo y pega aquí el enlace.",
    remove: "Quitar", busy: "Espera…", watch: "Ver",
    rule: "Usa solo fotos y vídeos tuyos o con derechos; nada de caras reconocibles sin consentimiento.",
    errors: { PHOTO_TOO_LARGE: "La foto supera 5 MB.", PHOTO_TYPE_NOT_ALLOWED: "Usa una foto JPG, PNG o WEBP.", VIDEO_LINK_NOT_ALLOWED: "Pega un enlace de YouTube o Vimeo.", GALLERY_LIMIT_REACHED: "Has llegado al límite de tu plan.", PAID_PLAN_REQUIRED: "Necesitas un plan activo.", default: "No se pudo completar, inténtalo de nuevo." },
  },
} as const;

function watchUrl(provider: string | null, id: string | null) {
  if (!id) return null;
  return provider === "vimeo" ? `https://vimeo.com/${id}` : `https://www.youtube.com/watch?v=${id}`;
}

/** Pannello fornitore: foto e video della galleria pubblica, con i limiti del piano. */
export default function GalleryManager() {
  const copy = COPY[resolveCarouselLanguage(useLocale())];
  const [listings, setListings] = useState<Listing[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const authHeaders = async (): Promise<HeadersInit | null> => {
    const { data } = await getBrowserClient().auth.getSession();
    return data.session?.access_token ? { Authorization: `Bearer ${data.session.access_token}` } : null;
  };

  const load = useCallback(async () => {
    const headers = await authHeaders();
    if (!headers) return;
    const response = await fetch("/api/my/gallery", { headers, cache: "no-store" });
    if (response.ok) setListings(((await response.json()) as { listings?: Listing[] }).listings ?? []);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const errorText = (code?: string) => (code && code in copy.errors ? copy.errors[code as keyof typeof copy.errors] : copy.errors.default);

  async function add(event: FormEvent<HTMLFormElement>, listing: Listing) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = new FormData(form);
    body.set("entity_type", listing.entity_type);
    body.set("entity_id", listing.id);
    const headers = await authHeaders();
    if (!headers) return;
    setBusy(true); setMessage(null);
    try {
      const response = await fetch("/api/my/gallery", { method: "POST", headers, body });
      if (!response.ok) { setMessage(errorText(((await response.json().catch(() => ({}))) as { error?: string }).error)); return; }
      form.reset();
      await load();
    } finally { setBusy(false); }
  }

  async function remove(id: string) {
    const headers = await authHeaders();
    if (!headers) return;
    setBusy(true); setMessage(null);
    try {
      const response = await fetch(`/api/my/gallery?id=${encodeURIComponent(id)}`, { method: "DELETE", headers });
      if (!response.ok) setMessage(copy.errors.default);
      await load();
    } finally { setBusy(false); }
  }

  if (!listings.length) return null;
  return (
    <div className="mb-6 rounded-2xl border border-gray-200 bg-white/70 p-6 shadow-sm">
      <h2 className="text-xl font-semibold">{copy.title}</h2>
      <p className="mt-1 text-sm text-gray-600">{copy.intro}</p>
      <p className="mt-1 text-xs text-gray-500">{copy.rule}</p>
      {message ? <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{message}</p> : null}
      {listings.map((listing) => (
        <div key={listing.id} className="mt-5 border-t border-gray-200 pt-4">
          <p className="font-medium">{listing.name}</p>
          {!listing.tier ? <p className="text-sm text-gray-600">{copy.noPlan}</p> : <>
            <h3 className="mt-3 text-sm font-semibold">{copy.photos} · {listing.photos.length} / {listing.limits.photos} {copy.used}</h3>
            <ul className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-5">
              {listing.photos.map((photo) => (
                <li key={photo.id} className="overflow-hidden rounded-lg border border-gray-200 bg-white">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo.url} alt={photo.caption || listing.name} className="h-24 w-full object-cover" />
                  <div className="flex items-center justify-between gap-2 p-2 text-xs">
                    <span className="truncate">{photo.caption}</span>
                    <button type="button" disabled={busy} onClick={() => void remove(photo.id)} className="rounded border border-gray-300 px-2 py-1 hover:bg-gray-50">{copy.remove}</button>
                  </div>
                </li>
              ))}
            </ul>
            {listing.photos.length < listing.limits.photos ? (
              <form onSubmit={(event) => void add(event, listing)} className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
                <input type="file" name="photo" accept="image/jpeg,image/png,image/webp" required className="text-sm" />
                <input type="text" name="caption" maxLength={80} placeholder={copy.caption} aria-label={copy.caption} className="rounded-lg border border-gray-300 px-3 py-2 text-sm" />
                <button type="submit" disabled={busy} className="rounded-lg bg-[#A3B59D] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{busy ? copy.busy : copy.addPhoto}</button>
              </form>
            ) : null}

            <h3 className="mt-5 text-sm font-semibold">{copy.videos} · {listing.videos.length} / {listing.limits.videos} {copy.used}</h3>
            <ul className="mt-2 space-y-2">
              {listing.videos.map((video) => (
                <li key={video.id} className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm">
                  <span className="truncate">{video.caption || `${video.provider === "vimeo" ? "Vimeo" : "YouTube"} · ${video.video_id}`}</span>
                  <span className="flex shrink-0 gap-2">
                    {watchUrl(video.provider, video.video_id) ? <a href={watchUrl(video.provider, video.video_id) as string} target="_blank" rel="noopener noreferrer" className="rounded border border-gray-300 px-2 py-1 text-xs hover:bg-gray-50">{copy.watch}</a> : null}
                    <button type="button" disabled={busy} onClick={() => void remove(video.id)} className="rounded border border-gray-300 px-2 py-1 text-xs hover:bg-gray-50">{copy.remove}</button>
                  </span>
                </li>
              ))}
            </ul>
            {listing.videos.length < listing.limits.videos ? (
              <form onSubmit={(event) => void add(event, listing)} className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
                <input type="url" name="video_url" required maxLength={300} placeholder={copy.videoPlaceholder} aria-label={copy.videoPlaceholder} className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm" />
                <input type="text" name="caption" maxLength={80} placeholder={copy.caption} aria-label={copy.caption} className="rounded-lg border border-gray-300 px-3 py-2 text-sm" />
                <button type="submit" disabled={busy} className="rounded-lg bg-[#A3B59D] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{busy ? copy.busy : copy.addVideo}</button>
              </form>
            ) : null}
            <p className="mt-1 text-xs text-gray-500">{copy.videoHint}</p>
          </>}
        </div>
      ))}
    </div>
  );
}
