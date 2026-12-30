'use client';
import { useEffect, useState } from 'react';
import { fill } from './copy';
import { formatPollDate, getUpdatesCopy } from './updatesCopy';

type Answer = 'yes' | 'maybe' | 'no';
type Option = { id: string; date: string; time: string };
type Poll = { options: Option[]; open: boolean; chosenOption: string | null; tally: Record<string, { yes: number; maybe: number; no: number }>; voters: number };
type Data = { announcements: { id: string; body: string; createdAt: string }[]; poll: Poll | null };
type Saved = { voteId: string; editKey: string; name: string; answers: Record<string, Answer> };

const storageKey = (token: string) => `budgetevento:datepoll:${token}`;
function newKey() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}
function readSaved(token: string): Saved | null {
  try { const raw = window.localStorage.getItem(storageKey(token)); return raw ? JSON.parse(raw) as Saved : null; } catch { return null; }
}

/** On the guest page: messages from the organisers and the date poll. Shows nothing when off or empty. */
export default function EventUpdates({ token, locale, defaultName }: { token: string; locale: string; defaultName?: string }) {
  const t = getUpdatesCopy(locale);
  const [data, setData] = useState<Data | null>(null);
  const [name, setName] = useState(''), [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [saved, setSaved] = useState<Saved | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState(''), [done, setDone] = useState(false);

  async function load() {
    const response = await fetch(`/api/rsvp/${token}/updates`, { cache: 'no-store' });
    if (response.ok) setData(await response.json() as Data);
  }
  useEffect(() => {
    const previous = readSaved(token);
    if (previous) { setSaved(previous); setName(previous.name); setAnswers(previous.answers); setDone(true); }
    void load().catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);
  useEffect(() => { if (defaultName) setName((current) => current || defaultName); }, [defaultName]);

  if (!data || (!data.announcements.length && !data.poll)) return null;
  const poll = data.poll;
  const chosen = poll?.options.find((o) => o.id === poll.chosenOption);

  async function vote(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    const current = Object.fromEntries(Object.entries(answers).filter(([id]) => poll?.options.some((o) => o.id === id)));
    if (!name.trim() || !Object.keys(current).length) { setError(t.invalidVote); return; }
    setBusy(true);
    try {
      const editKey = saved?.editKey || newKey();
      const response = await fetch(`/api/rsvp/${token}/updates`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ voteId: saved?.voteId || null, editKey, name: name.trim(), answers: current }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) { setError(result.error === 'POLL_CLOSED' ? t.pollClosed : result.error === 'POLL_LIMIT_REACHED' ? t.pollLimit : result.error === 'INVALID_VOTE' ? t.invalidVote : t.voteError); if (result.error === 'POLL_CLOSED') void load(); return; }
      const next = { voteId: result.vote.voteId as string, editKey, name: name.trim(), answers: current };
      try { window.localStorage.setItem(storageKey(token), JSON.stringify(next)); } catch { /* private mode: the vote is saved anyway */ }
      setSaved(next); setDone(true); void load();
    } catch { setError(t.voteError); } finally { setBusy(false); }
  }

  return <>
    {data.announcements.length > 0 && <section aria-labelledby="rsvp-updates" className="space-y-2">
      <h2 id="rsvp-updates" className="text-xl font-semibold">{t.guestMessagesTitle}</h2>
      <ul className="space-y-2">{data.announcements.map((m) => <li key={m.id} className="min-w-0 rounded-xl border bg-white p-3">
        <p className="whitespace-pre-line break-words">{m.body}</p>
        <p className="mt-1 text-xs">{new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(new Date(m.createdAt))}</p>
      </li>)}</ul>
    </section>}
    {poll && <section aria-labelledby="rsvp-date-poll" className="space-y-3 rounded-2xl border p-5">
      <h2 id="rsvp-date-poll" className="text-xl font-semibold">{t.guestPollTitle}</h2>
      {!poll.open && <p role="status" className="rounded-xl bg-sage-50 p-3 font-semibold">{chosen ? fill(t.chosenGuest, { date: formatPollDate(locale, chosen) }) : t.pollClosed}</p>}
      {poll.open && <form onSubmit={vote} className="space-y-3" noValidate>
        <p className="text-sm">{t.guestPollIntro}</p>
        <label className="grid gap-1">{t.yourName}<input className="app-input min-h-11" maxLength={120} autoComplete="name" value={name} onChange={(e) => { setName(e.target.value); setDone(false); }} /></label>
        {poll.options.map((o) => {
          const c = poll.tally[o.id] || { yes: 0, maybe: 0, no: 0 };
          return <fieldset key={o.id} className="min-w-0 space-y-1 rounded-xl border p-3">
            <legend className="px-1 font-semibold">{formatPollDate(locale, o)}</legend>
            <div className="flex flex-wrap gap-x-4">{(['yes', 'maybe', 'no'] as Answer[]).map((a) => <label key={a} className="flex min-h-11 items-center gap-2">
              <input type="radio" name={`poll-${o.id}`} checked={answers[o.id] === a} onChange={() => { setAnswers((list) => ({ ...list, [o.id]: a })); setDone(false); }} />{t[a]}
            </label>)}</div>
            <p className="text-xs">{fill(t.counts, c)}</p>
          </fieldset>;
        })}
        <p className="text-sm">{t.votePrivacy}{poll.voters ? ` ${fill(t.voters, { count: poll.voters })}` : ''}</p>
        {error && <p role="alert" className="font-semibold text-red-700">{error}</p>}
        {done && saved && <p role="status" className="rounded-xl bg-sage-50 p-3 font-semibold">{fill(t.voteThanks, { name: saved.name })}</p>}
        <button type="submit" disabled={busy} className="app-button app-button--primary min-h-11 w-full">{busy ? t.sending : saved ? t.updateVote : t.sendVote}</button>
      </form>}
    </section>}
  </>;
}
