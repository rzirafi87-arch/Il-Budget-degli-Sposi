import { SHOWCASE_BUCKET, type ShowcaseEntityType, type ShowcaseTier } from "@/lib/catalogShowcase";
import { getServiceClient } from "@/lib/supabaseServer";

/**
 * Galleria della scheda (fornitore, location, luogo di culto): foto caricate e video
 * (link YouTube o Vimeo, nessun file video sul nostro spazio). Solo con abbonamento attivo;
 * più alto il piano, più foto e video.
 */
export const GALLERY_BUCKET = SHOWCASE_BUCKET;
export const GALLERY_LIMITS: Record<ShowcaseTier, { photos: number; videos: number }> = {
  base: { photos: 5, videos: 1 },
  premium: { photos: 10, videos: 3 },
  premium_plus: { photos: 40, videos: 10 },
};
/** Tetto assoluto nel database (Premium Plus), contro i caricamenti in parallelo. */
export const GALLERY_HARD_CAP = { photos: 40, videos: 10 } as const;

export const GALLERY_TABLE: Record<ShowcaseEntityType, "suppliers" | "locations" | "churches"> = {
  supplier: "suppliers",
  location: "locations",
  church: "churches",
};

export type GalleryVideo = { provider: "youtube" | "vimeo"; id: string; embedUrl: string; watchUrl: string };

/**
 * Accetta solo link di YouTube o Vimeo e li trasforma nel player ufficiale
 * (YouTube in modalità privacy avanzata). Tutto il resto viene rifiutato.
 */
export function parseVideoUrl(raw: unknown): GalleryVideo | null {
  if (typeof raw !== "string") return null;
  const text = raw.trim();
  if (!text || text.length > 300) return null;
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.toLowerCase().replace(/^www\.|^m\./, "");

  let youtubeId: string | null = null;
  if (host === "youtu.be") youtubeId = url.pathname.split("/")[1] ?? null;
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (url.pathname === "/watch") youtubeId = url.searchParams.get("v");
    else {
      const match = url.pathname.match(/^\/(?:embed|shorts|live)\/([^/?#]+)/);
      youtubeId = match ? match[1] : null;
    }
  }
  if (youtubeId !== null) {
    if (!/^[A-Za-z0-9_-]{11}$/.test(youtubeId)) return null;
    return {
      provider: "youtube",
      id: youtubeId,
      embedUrl: `https://www.youtube-nocookie.com/embed/${youtubeId}`,
      watchUrl: `https://www.youtube.com/watch?v=${youtubeId}`,
    };
  }

  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const match = url.pathname.match(/^\/(?:video\/)?(\d{6,12})(?:\/|$)/);
    if (!match) return null;
    return {
      provider: "vimeo",
      id: match[1],
      embedUrl: `https://player.vimeo.com/video/${match[1]}`,
      watchUrl: `https://vimeo.com/${match[1]}`,
    };
  }
  return null;
}

export function cleanCaption(value: unknown): string | null {
  if (typeof value !== "string") return null;
  return value.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 80) || null;
}

/** Cancella tutta la galleria di una persona (righe e file). Usata alla cancellazione dell'account. */
export async function cleanupGalleryMedia(ownerId: string): Promise<boolean> {
  const db = getServiceClient();
  const rows = await db.from("catalog_gallery_media").select("id, object_path").eq("owner_id", ownerId);
  if (rows.error) return rows.error.code === "PGRST205" || rows.error.code === "42P01";
  const paths = (rows.data ?? [])
    .map((row: { object_path: string | null }) => row.object_path)
    .filter((path): path is string => Boolean(path));
  if (paths.length) {
    const removed = await db.storage.from(GALLERY_BUCKET).remove(paths);
    if (removed.error) return false;
  }
  const deleted = await db.from("catalog_gallery_media").delete().eq("owner_id", ownerId);
  return !deleted.error;
}
