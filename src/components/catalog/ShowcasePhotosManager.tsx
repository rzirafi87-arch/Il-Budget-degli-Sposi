"use client";

import { resolveCarouselLanguage } from "@/components/ImageCarousel";
import { getBrowserClient } from "@/lib/supabaseBrowser";
import { useLocale } from "next-intl";
import { FormEvent, useCallback, useEffect, useState } from "react";

type Listing = { entity_type: string; id: string; name: string; tier: string | null; limit: number; photos: Array<{ id: string; caption: string | null; url: string }> };

const COPY = {
  it: { title: "Foto nel carosello «In evidenza»", intro: "Con un abbonamento attivo le tue foto passano nel carosello in cima alla tua categoria, a chi cerca nella tua zona, con la scritta «In evidenza». Base 1 foto, Premium 3, Premium Plus 5: più foto, più passaggi.", noPlan: "Serve un abbonamento attivo per mostrare foto nel carosello.", used: "foto usate", caption: "Didascalia (facoltativa)", add: "Carica foto", remove: "Togli", busy: "Attendi…", errors: { PHOTO_TOO_LARGE: "La foto supera 5 MB.", PHOTO_TYPE_NOT_ALLOWED: "Usa una foto JPG, PNG o WEBP.", PHOTO_LIMIT_REACHED: "Hai raggiunto le foto del tuo piano.", PAID_PLAN_REQUIRED: "Serve un abbonamento attivo.", default: "Operazione non riuscita, riprova." }, rule: "Usa solo foto tue o di cui hai i diritti; niente volti riconoscibili senza consenso." },
  en: { title: "Photos in the “Featured” carousel", intro: "With an active plan your photos rotate in the carousel at the top of your category, for people searching in your area, labelled “Featured”. Base 1 photo, Premium 3, Premium Plus 5: more photos, more appearances.", noPlan: "An active plan is needed to show photos in the carousel.", used: "photos used", caption: "Caption (optional)", add: "Upload photo", remove: "Remove", busy: "Please wait…", errors: { PHOTO_TOO_LARGE: "The photo is over 5 MB.", PHOTO_TYPE_NOT_ALLOWED: "Use a JPG, PNG or WEBP photo.", PHOTO_LIMIT_REACHED: "You have used all the photos of your plan.", PAID_PLAN_REQUIRED: "An active plan is needed.", default: "Something went wrong, try again." }, rule: "Only use photos you own or have rights to; no recognisable faces without consent." },
  es: { title: "Fotos en el carrusel «Destacado»", intro: "Con un plan activo tus fotos pasan en el carrusel de tu categoría, para quien busca en tu zona, con la etiqueta «Destacado». Base 1 foto, Premium 3, Premium Plus 5: más fotos, más pasadas.", noPlan: "Necesitas un plan activo para mostrar fotos en el carrusel.", used: "fotos usadas", caption: "Pie de foto (opcional)", add: "Subir foto", remove: "Quitar", busy: "Espera…", errors: { PHOTO_TOO_LARGE: "La foto supera 5 MB.", PHOTO_TYPE_NOT_ALLOWED: "Usa una foto JPG, PNG o WEBP.", PHOTO_LIMIT_REACHED: "Has usado todas las fotos de tu plan.", PAID_PLAN_REQUIRED: "Necesitas un plan activo.", default: "No se pudo completar, inténtalo de nuevo." }, rule: "Usa solo fotos tuyas o con derechos; nada de caras reconocibles sin consentimiento." },
} as const;

/** Lets a supplier upload and remove the photos that their paid plan shows in the catalog carousel. */
export default function ShowcasePhotosManager() {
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
    const response = await fetch("/api/my/showcase-photos", { headers, cache: "no-store" });
    if (response.ok) setListings(((await response.json()) as { listings?: Listing[] }).listings ?? []);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const errorText = (code?: string) => (code && code in copy.errors ? copy.errors[code as keyof typeof copy.errors] : copy.errors.default);

  async function upload(event: FormEvent<HTMLFormElement>, listing: Listing) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = new FormData(form);
    body.set("entity_type", listing.entity_type);
    body.set("entity_id", listing.id);
    const headers = await authHeaders();
    if (!headers) return;
    setBusy(true); setMessage(null);
    try {
      const response = await fetch("/api/my/showcase-photos", { method: "POST", headers, body });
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
      const response = await fetch(`/api/my/showcase-photos?id=${encodeURIComponent(id)}`, { method: "DELETE", headers });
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
            <p className="text-sm text-gray-600">{listing.photos.length} / {listing.limit} {copy.used}</p>
            <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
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
            {listing.photos.length < listing.limit ? (
              <form onSubmit={(event) => void upload(event, listing)} className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
                <input type="file" name="photo" accept="image/jpeg,image/png,image/webp" required className="text-sm" />
                <input type="text" name="caption" maxLength={80} placeholder={copy.caption} aria-label={copy.caption} className="rounded-lg border border-gray-300 px-3 py-2 text-sm" />
                <button type="submit" disabled={busy} className="rounded-lg bg-[#A3B59D] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{busy ? copy.busy : copy.add}</button>
              </form>
            ) : null}
          </>}
        </div>
      ))}
    </div>
  );
}
