'use client';
import { useEffect, useState } from 'react';
import { celebrationHeaders } from './CelebrationWorkspace';
import { splitCopy } from './splitCopy';

type Link = { token: string; enabled: boolean };
type Props = { eventId: string; locale: string; disabled: boolean };

/** Organiser's group link: friends open it to see and update the shared expenses, without an account. */
export default function SplitLinkShare({ eventId, locale, disabled }: Props) {
  const t = splitCopy(locale);
  const [link, setLink] = useState<Link | null>(null), [busy, setBusy] = useState(false), [message, setMessage] = useState(''), [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    void (async () => {
      const response = await fetch(`/api/my/split-link?eventId=${encodeURIComponent(eventId)}`, { headers: await celebrationHeaders(), cache: 'no-store' });
      if (!response.ok) throw new Error();
      const body = await response.json() as { eventId: string; link: Link | null };
      if (active && body.eventId === eventId) setLink(body.link);
    })().catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [eventId]);
  const act = async (action: 'create' | 'rotate' | 'disable' | 'enable') => {
    setBusy(true); setError(false); setMessage('');
    try {
      const response = await fetch('/api/my/split-link', { method: 'POST', headers: await celebrationHeaders(), body: JSON.stringify({ eventId, action }) });
      if (!response.ok) throw new Error();
      setLink((await response.json() as { link: Link }).link);
    } catch { setError(true); } finally { setBusy(false); }
  };
  const url = link ? `${window.location.origin}/${locale}/spese/${link.token}` : '';
  const copy = async () => { try { await navigator.clipboard.writeText(url); setMessage(t.copied); } catch { setMessage(url); } };
  const button = 'app-button app-button--outline min-h-11';
  return <div className="grid min-w-0 gap-2 rounded-xl border bg-white p-3" data-testid="split-link">
    <h3 className="font-semibold">{t.shareTitle}</h3><p className="text-sm">{t.shareHint}</p>
    {!link && <button type="button" className="app-button app-button--primary min-h-11" disabled={disabled || busy} onClick={() => void act('create')}>{t.createLink}</button>}
    {link && link.enabled && <>
      <input className="app-input min-h-11 w-full min-w-0" readOnly value={url} aria-label={t.copyLink} onFocus={e => e.currentTarget.select()} />
      <div className="flex flex-wrap gap-2">
        <button type="button" className={button} onClick={() => void copy()}>{t.copyLink}</button>
        <button type="button" className={button} disabled={disabled || busy} onClick={() => void act('rotate')}>{t.rotateLink}</button>
        <button type="button" className={button} disabled={disabled || busy} onClick={() => void act('disable')}>{t.disableLink}</button>
      </div>
    </>}
    {link && !link.enabled && <><p>{t.linkOff}</p><button type="button" className={button} disabled={disabled || busy} onClick={() => void act('enable')}>{t.enableLink}</button></>}
    {message && <p role="status" className="text-sm break-all">{message}</p>}
    {error && <p role="alert" className="text-sm">{t.shareError}</p>}
  </div>;
}
