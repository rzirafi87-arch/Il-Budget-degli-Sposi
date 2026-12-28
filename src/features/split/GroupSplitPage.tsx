'use client';
import { useCallback, useEffect, useState } from 'react';
import SplitExpenses from '@/features/events/celebrations/SplitExpenses';
import { validSplit, type Split } from '@/features/events/celebrations/split';
import { splitCopy } from '@/features/events/celebrations/splitCopy';

type Loaded = { eventName: string | null; currency: string; revision: number; split: Split };

/** Friends' page behind the group link: only the shared expenses of one celebration, no account. */
export default function GroupSplitPage({ token, locale }: { token: string; locale: string }) {
  const t = splitCopy(locale);
  const [data, setData] = useState<Loaded | null>(null), [state, setState] = useState<'loading' | 'closed' | 'error' | 'ready'>('loading');
  const [dirty, setDirty] = useState(false), [busy, setBusy] = useState(false), [notice, setNotice] = useState(''), [alert, setAlert] = useState('');
  const load = useCallback(async () => {
    const response = await fetch(`/api/split/${encodeURIComponent(token)}`, { cache: 'no-store' });
    if (response.status === 404) { setState('closed'); return; }
    if (!response.ok) { setState('error'); return; }
    const body = await response.json() as Loaded;
    if (!validSplit(body.split)) { setState('error'); return; }
    setData(body); setDirty(false); setState('ready');
  }, [token]);
  useEffect(() => { void load().catch(() => setState('error')); }, [load]);
  const save = async () => {
    if (!data) return;
    setBusy(true); setNotice(''); setAlert('');
    try {
      const response = await fetch(`/api/split/${encodeURIComponent(token)}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ revision: data.revision, split: data.split }) });
      if (response.status === 409) { await load(); setAlert(t.conflict); return; }
      if (response.status === 404) { setState('closed'); return; }
      if (response.status === 400) { setAlert(t.invalid); return; }
      if (!response.ok) throw new Error();
      const body = await response.json() as { revision: number; split: Split };
      setData({ ...data, revision: body.revision, split: body.split }); setDirty(false); setNotice(t.saved);
    } catch { setAlert(t.loadError); } finally { setBusy(false); }
  };
  if (state === 'loading') return <p role="status" className="mx-auto max-w-xl">…</p>;
  if (state === 'closed') return <p role="alert" className="mx-auto max-w-xl">{t.closed}</p>;
  if (state === 'error' || !data) return <div className="mx-auto max-w-xl space-y-3"><p role="alert">{t.loadError}</p><button type="button" className="app-button app-button--primary min-h-11" onClick={() => { setState('loading'); void load().catch(() => setState('error')); }}>↻</button></div>;
  return <div className="mx-auto grid max-w-xl gap-4">
    <header><p className="text-sm">{t.pageTitle}</p><h1 className="text-2xl font-semibold">{data.eventName}</h1></header>
    <SplitExpenses split={data.split} locale={locale} currency={data.currency} disabled={busy} onChange={split => { setData({ ...data, split }); setDirty(true); setNotice(''); }} />
    {alert && <p role="alert">{alert}</p>}{notice && <p role="status">{notice}</p>}
    <div className="sticky bottom-3 rounded-xl border bg-white p-3 shadow-lg">{dirty && <p>{t.unsaved}</p>}<button type="button" className="app-button app-button--primary w-full min-h-11" disabled={busy || !dirty} onClick={() => void save()}>{busy ? t.saving : t.save}</button></div>
  </div>;
}
