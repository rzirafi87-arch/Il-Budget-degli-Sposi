'use client';
import { useCallback, useEffect, useState } from 'react';
import { getBrowserClient } from '@/lib/supabaseBrowser';
import { fill, getPhotoCopy } from './copy';

// Official social pages. Links stay hidden until the pages exist and these are set.
const SOCIAL = [
  { key: 'facebook', url: process.env.NEXT_PUBLIC_SOCIAL_FACEBOOK_URL },
  { key: 'instagram', url: process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM_URL },
].filter((item): item is { key: 'facebook' | 'instagram'; url: string } => Boolean(item.url && /^https:\/\//.test(item.url)));

type GalleryPhoto = { id: string; uploaderName: string | null; url: string | null; likes: number; liked: boolean };

async function authHeaders(): Promise<Record<string, string>> {
  const { data } = await getBrowserClient().auth.getSession();
  return data.session ? { Authorization: `Bearer ${data.session.access_token}` } : {};
}

/** Public photos of a celebration. Anyone with the link sees them; only signed-in users can like. */
export default function PublicGallery({ token, locale }: { token: string; locale: string }) {
  const t = getPhotoCopy(locale);
  const [photos, setPhotos] = useState<GalleryPhoto[] | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const [pending, setPending] = useState<string | null>(null), [error, setError] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch(`/api/photo-upload/${encodeURIComponent(token)}/gallery`, { headers: await authHeaders(), cache: 'no-store' });
    if (!response.ok) { setPhotos([]); return; }
    const body = await response.json();
    setPhotos(body.photos || []);
    setSignedIn(Boolean(body.signedIn));
  }, [token]);
  useEffect(() => { void load().catch(() => setPhotos([])); }, [load]);

  async function toggle(photo: GalleryPhoto) {
    setPending(photo.id); setError(false);
    try {
      const response = await fetch(`/api/photo-upload/${encodeURIComponent(token)}/like`, {
        method: 'POST', headers: { ...(await authHeaders()), 'Content-Type': 'application/json' },
        body: JSON.stringify({ photoId: photo.id, like: !photo.liked }),
      });
      if (!response.ok) { setError(true); return; }
      const body = await response.json();
      setPhotos(current => (current || []).map(item => item.id === photo.id ? { ...item, liked: body.liked, likes: body.likes } : item));
    } catch { setError(true); } finally { setPending(null); }
  }

  if (photos === null) return null;
  const next = typeof window === 'undefined' ? '' : encodeURIComponent(window.location.pathname);
  return <section aria-labelledby="public-gallery-title" className="mx-auto mt-10 grid max-w-xl gap-3">
    <h2 id="public-gallery-title" className="text-xl font-semibold">{t.galleryTitle}</h2>
    {photos.length === 0 ? <p className="text-sm">{t.galleryEmpty}</p> : <>
      {!signedIn && <p className="text-sm"><a className="underline" href={`/${locale}/auth?next=${next}`}>{t.loginToLike}</a></p>}
      {error && <p role="alert">{t.error}</p>}
      <ul className="grid grid-cols-2 gap-3">{photos.map(photo => <li key={photo.id} className="space-y-1 rounded-xl border p-2">
        {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URLs, not optimisable */}
        {photo.url && <img src={photo.url} alt={photo.uploaderName ? fill(t.by, { name: photo.uploaderName }) : t.galleryTitle} loading="lazy" className="aspect-square w-full rounded-lg object-cover" />}
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs">{fill(t.likes, { count: photo.likes })}</span>
          {signedIn && <button type="button" aria-pressed={photo.liked} disabled={pending === photo.id} className="min-h-9 rounded-lg border px-2 text-xs" onClick={() => void toggle(photo)}>{photo.liked ? `♥ ${t.unlike}` : `♡ ${t.like}`}</button>}
        </div>
        {SOCIAL.length > 0 && <p className="text-xs">{t.followUs} {SOCIAL.map((item, index) => <span key={item.key}>{index > 0 && ' · '}<a className="underline" href={item.url} target="_blank" rel="noopener noreferrer">{t[item.key]}</a></span>)}</p>}
      </li>)}</ul>
    </>}
  </section>;
}
