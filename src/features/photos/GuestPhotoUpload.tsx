'use client';
import { useEffect, useState } from 'react';
import { fill, getPhotoCopy } from './copy';

const MAX_SIDE = 2048;

/** Re-encodes the photo in the browser: smaller upload, and the GPS/EXIF data never leaves the phone. */
export async function shrinkPhoto(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext('2d');
    if (!context) return file;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    return blob || file;
  } catch {
    return file;
  }
}

type Status = { kind: 'idle' } | { kind: 'sending'; done: number; total: number } | { kind: 'done'; sent: number; failed: number; reason?: string };

export default function GuestPhotoUpload({ token, locale }: { token: string; locale: string }) {
  const t = getPhotoCopy(locale);
  const [info, setInfo] = useState<{ eventName: string | null } | 'closed' | 'loading'>('loading');
  const [name, setName] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: 'idle' });

  useEffect(() => {
    let alive = true;
    fetch(`/api/photo-upload/${encodeURIComponent(token)}`, { cache: 'no-store' })
      .then(async response => { if (!alive) return; setInfo(response.ok ? await response.json() : 'closed'); })
      .catch(() => { if (alive) setInfo('closed'); });
    return () => { alive = false; };
  }, [token]);

  async function send() {
    if (!files.length || !consent) return;
    let sent = 0, failed = 0, reason: string | undefined;
    for (let index = 0; index < files.length; index += 1) {
      setStatus({ kind: 'sending', done: index + 1, total: files.length });
      const form = new FormData();
      form.set('photo', await shrinkPhoto(files[index]), 'photo.jpg');
      form.set('name', name);
      form.set('consent', 'yes');
      try {
        const response = await fetch(`/api/photo-upload/${encodeURIComponent(token)}`, { method: 'POST', body: form });
        if (response.ok) { sent += 1; continue; }
        failed += 1;
        const body = await response.json().catch(() => ({}));
        reason = body.error;
        if (body.error === 'LINK_CLOSED' || body.error === 'PHOTO_LIMIT_REACHED') { failed += files.length - index - 1; break; }
      } catch { failed += 1; }
    }
    setStatus({ kind: 'done', sent, failed, reason });
    setFiles([]);
  }

  if (info === 'loading') return <p aria-live="polite">{t.loading}</p>;
  if (info === 'closed') return <p role="alert" className="rounded-2xl border p-4">{t.closed}</p>;
  const reasonText = status.kind === 'done' && status.reason ? ({ LINK_CLOSED: t.closed, PHOTO_LIMIT_REACHED: t.limit, PHOTO_TOO_LARGE: t.tooLarge, PHOTO_TYPE_NOT_ALLOWED: t.wrongType } as Record<string, string>)[status.reason] : undefined;
  return <section className="mx-auto grid max-w-xl gap-4">
    <h1 className="text-2xl font-bold">{t.uploadTitle}</h1>
    {info.eventName && <p className="font-semibold">{fill(t.uploadFor, { name: info.eventName })}</p>}
    <p>{t.uploadIntro}</p>
    <form className="grid gap-4" onSubmit={e => { e.preventDefault(); void send(); }}><fieldset disabled={status.kind === 'sending'} className="grid gap-4">
      <label className="grid gap-1">{t.yourName}<input className="min-h-11 rounded-lg border p-3" maxLength={60} value={name} onChange={e => setName(e.target.value)} autoComplete="name" /></label>
      <label className="grid gap-1">{t.choose}<input className="min-h-11 rounded-lg border p-3" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" multiple onChange={e => setFiles(Array.from(e.target.files || []).slice(0, 30))} /></label>
      <label className="flex items-start gap-2"><input type="checkbox" className="mt-1 h-5 w-5" checked={consent} onChange={e => setConsent(e.target.checked)} /><span>{t.consent}</span></label>
      <button type="submit" className="min-h-11 rounded-lg bg-[#4f6d5c] px-4 font-semibold text-white disabled:opacity-50" disabled={!files.length || !consent}>{t.send}</button>
    </fieldset></form>
    <div aria-live="polite">
      {status.kind === 'sending' && <p>{fill(t.sending, { done: status.done, total: status.total })}</p>}
      {status.kind === 'done' && status.sent > 0 && <p className="font-semibold">{fill(t.sent, { count: status.sent })}</p>}
      {status.kind === 'done' && status.failed > 0 && <p role="alert">{fill(t.failed, { count: status.failed })}{reasonText ? ` ${reasonText}` : ''}</p>}
    </div>
  </section>;
}
