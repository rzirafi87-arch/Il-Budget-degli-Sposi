'use client';
import { useCallback, useEffect, useState } from 'react';
import { celebrationHeaders } from '@/features/events/celebrations/CelebrationWorkspace';
import { fill, getPhotoCopy } from './copy';

type Link = { token: string; enabled: boolean; maxPhotos: number };
type Photo = { id: string; uploaderName: string | null; visibility: 'private' | 'public'; createdAt: string; url: string | null; likes: number };
type State = { link: Link | null; photos: Photo[] };

/** Organiser view: the private guest link and the photos received. Hidden when the feature is off. */
export default function GuestPhotos({ eventId, locale }: { eventId: string; locale: string }) {
  const t = getPhotoCopy(locale);
  const [state, setState] = useState<State | null | 'off'>(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState(false), [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch(`/api/my/photos?eventId=${eventId}`, { headers: await celebrationHeaders(), cache: 'no-store' });
    if (response.status === 404) { setState('off'); return; }
    if (!response.ok) { setError(true); return; }
    const body = await response.json();
    if (body.eventId === eventId) setState({ link: body.link, photos: body.photos });
  }, [eventId]);
  useEffect(() => { void load().catch(() => setError(true)); }, [load]);

  async function run(work: () => Promise<Response>) {
    setBusy(true); setError(false);
    try { const response = await work(); if (!response.ok) setError(true); await load(); } catch { setError(true); } finally { setBusy(false); }
  }
  const linkAction = (action: 'create' | 'rotate' | 'disable' | 'enable') => run(async () => fetch('/api/my/photos', { method: 'POST', headers: await celebrationHeaders(), body: JSON.stringify({ eventId, action }) }));
  const setVisibility = (photo: Photo) => run(async () => fetch(`/api/my/photos/${photo.id}`, { method: 'PATCH', headers: await celebrationHeaders(), body: JSON.stringify({ eventId, visibility: photo.visibility === 'public' ? 'private' : 'public' }) }));
  const remove = (photo: Photo) => { if (window.confirm(t.confirmRemove)) void run(async () => fetch(`/api/my/photos/${photo.id}?eventId=${eventId}`, { method: 'DELETE', headers: await celebrationHeaders() })); };

  if (state === 'off' || state === null) return null;
  const url = state.link ? `${window.location.origin}/${locale}/foto/${state.link.token}` : '';
  return <section id="guest-photos" aria-labelledby="guest-photos-title" className="scroll-mt-64 space-y-3 rounded-2xl border p-4">
    <h2 id="guest-photos-title" className="text-xl font-semibold">{t.sectionTitle}</h2>
    <p className="text-sm">{t.sectionIntro}</p>
    {!state.link && <button type="button" disabled={busy} className="min-h-11 rounded-lg border px-4 font-semibold" onClick={() => void linkAction('create')}>{t.createLink}</button>}
    {state.link && <div className="space-y-2">
      {state.link.enabled
        ? <><input readOnly aria-label={t.copyLink} className="min-h-11 w-full rounded-lg border p-3 text-sm" value={url} onFocus={e => e.currentTarget.select()} />
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} className="min-h-11 rounded-lg border px-4" onClick={() => { void navigator.clipboard?.writeText(url).then(() => setCopied(true)); }}>{copied ? t.copied : t.copyLink}</button>
            <button type="button" disabled={busy} className="min-h-11 rounded-lg border px-4" title={t.rotateHint} onClick={() => void linkAction('rotate')}>{t.rotate}</button>
            <button type="button" disabled={busy} className="min-h-11 rounded-lg border px-4" onClick={() => void linkAction('disable')}>{t.disable}</button>
          </div></>
        : <><p role="status">{t.linkOff}</p><button type="button" disabled={busy} className="min-h-11 rounded-lg border px-4" onClick={() => void linkAction('enable')}>{t.enable}</button></>}
      <p className="text-sm">{fill(t.count, { count: state.photos.length, max: state.link.maxPhotos })} · {t.publicHint}</p>
    </div>}
    {error && <p role="alert">{t.error}</p>}
    {state.photos.length === 0 ? <p className="text-sm">{t.empty}</p> : <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">{state.photos.map(photo => <li key={photo.id} className="space-y-1 rounded-xl border p-2">
      {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URLs, not optimisable */}
      {photo.url && <a href={photo.url} target="_blank" rel="noopener noreferrer"><img src={photo.url} alt={photo.uploaderName ? fill(t.by, { name: photo.uploaderName }) : t.sectionTitle} loading="lazy" className="aspect-square w-full rounded-lg object-cover" /></a>}
      <p className="text-xs">{photo.visibility === 'public' ? `${t.public} · ${fill(t.likes, { count: photo.likes })}` : t.private}{photo.uploaderName ? ` · ${fill(t.by, { name: photo.uploaderName })}` : ''}</p>
      <div className="flex flex-wrap gap-1">
        <button type="button" disabled={busy} className="min-h-9 rounded-lg border px-2 text-xs" onClick={() => void setVisibility(photo)}>{photo.visibility === 'public' ? t.makePrivate : t.makePublic}</button>
        <button type="button" disabled={busy} className="min-h-9 rounded-lg border px-2 text-xs text-red-700" onClick={() => remove(photo)}>{t.remove}</button>
      </div>
    </li>)}</ul>}
  </section>;
}
