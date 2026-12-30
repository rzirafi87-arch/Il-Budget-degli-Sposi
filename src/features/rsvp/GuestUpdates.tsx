'use client';
import { useCallback, useEffect, useState } from 'react';
import { celebrationHeaders } from '@/features/events/celebrations/CelebrationWorkspace';
import { fill } from './copy';
import { formatPollDate, getUpdatesCopy } from './updatesCopy';

type Option = { id: string; date: string; time: string };
type Tally = Record<string, { yes: number; maybe: number; no: number }>;
type Vote = { id: string; name: string; answers: Record<string, 'yes' | 'maybe' | 'no'>; updatedAt: string };
type Poll = { options: Option[]; open: boolean; chosenOption: string | null; tally: Tally; best: string | null; votes: Vote[] };
type Message = { id: string; body: string; createdAt: string };
type State = { link: { token: string; enabled: boolean } | null; announcements: Message[]; poll: Poll | null };
type Draft = { id?: string; date: string; time: string };

const wa = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;
const emptyDrafts = (): Draft[] => [{ date: '', time: '' }, { date: '', time: '' }];

/** Organiser view: a message every guest sees on the event page, and a poll to choose the date. */
export default function GuestUpdates({ eventId, locale }: { eventId: string; locale: string }) {
  const t = getUpdatesCopy(locale);
  const [state, setState] = useState<State | null | 'off'>(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [text, setText] = useState(''), [drafts, setDrafts] = useState<Draft[]>(emptyDrafts()), [editing, setEditing] = useState(false), [confirmDelete, setConfirmDelete] = useState(false);

  const apply = useCallback(async (response: Response) => {
    if (response.status === 404) { setState('off'); return false; }
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(body.error === 'TOO_MANY_MESSAGES' ? t.tooMany : body.error === 'INVALID_MESSAGE' ? t.invalidMessage : body.error === 'INVALID_POLL' ? t.invalidPoll : t.error);
      return false;
    }
    if (body.eventId !== eventId) return false;
    setState({ link: body.link, announcements: body.announcements, poll: body.poll });
    return true;
  }, [eventId, t]);
  const load = useCallback(async () => { await apply(await fetch(`/api/my/guest-updates?eventId=${eventId}`, { headers: await celebrationHeaders(), cache: 'no-store' })); }, [apply, eventId]);
  useEffect(() => { void load().catch(() => setError(t.error)); }, [load, t.error]);
  // The guest page link is created or closed in the section above: follow it.
  useEffect(() => {
    const onChange = () => { void load().catch(() => setError(t.error)); };
    window.addEventListener('event-rsvp-link-changed', onChange);
    return () => window.removeEventListener('event-rsvp-link-changed', onChange);
  }, [load, t.error]);

  async function act(action: string, extra: Record<string, unknown> = {}) {
    setBusy(true); setError(''); setConfirmDelete(false);
    try { return await apply(await fetch('/api/my/guest-updates', { method: 'POST', headers: await celebrationHeaders(), body: JSON.stringify({ eventId, action, ...extra }) })); }
    catch { setError(t.error); return false; } finally { setBusy(false); }
  }

  if (state === 'off' || state === null) return null;
  const url = state.link ? `${window.location.origin}/${locale}/evento/${state.link.token}` : '';
  const live = Boolean(state.link?.enabled);
  const poll = state.poll;
  const label = (id: string | null) => { const o = poll?.options.find((x) => x.id === id); return o ? formatPollDate(locale, o) : ''; };
  const startEditing = () => { setDrafts(poll ? poll.options.map((o) => ({ ...o })) : emptyDrafts()); setEditing(true); };
  const setDraft = (i: number, patch: Partial<Draft>) => setDrafts((list) => list.map((d, j) => (j === i ? { ...d, ...patch } : d)));

  async function publish(event: React.FormEvent) {
    event.preventDefault();
    if (!text.trim() || text.length > 1000) { setError(t.invalidMessage); return; }
    if (await act('announce', { body: text })) setText('');
  }
  async function savePoll(event: React.FormEvent) {
    event.preventDefault();
    const options = drafts.filter((d) => d.date).map((d) => ({ ...(d.id ? { id: d.id } : {}), date: d.date, time: d.time }));
    const slots = new Set(options.map((o) => `${o.date} ${o.time}`));
    if (options.length < 2 || options.length > 8 || slots.size !== options.length) { setError(t.invalidPoll); return; }
    if (await act('savePoll', { options })) setEditing(false);
  }

  return <section id="guest-updates" aria-labelledby="guest-updates-title" className="scroll-mt-64 space-y-4 rounded-2xl border p-4">
    <h2 id="guest-updates-title" className="text-xl font-semibold">{t.sectionTitle}</h2>
    <p className="text-sm">{t.intro}</p>
    {!state.link && <p role="status" className="rounded-xl bg-sage-50 p-3 text-sm font-semibold">{t.needLink}</p>}
    {state.link && !live && <p role="status" className="rounded-xl bg-sage-50 p-3 text-sm font-semibold">{t.linkOff}</p>}
    {error && <p role="alert" className="font-semibold text-red-700">{error}</p>}

    <div className="space-y-2">
      <h3 className="font-semibold">{t.messagesTitle}</h3>
      <form onSubmit={publish} className="space-y-2">
        <label className="grid gap-1">{t.messageLabel}<textarea className="app-input min-h-24" maxLength={1000} placeholder={t.messagePlaceholder} value={text} onChange={(e) => setText(e.target.value)} /></label>
        <button type="submit" disabled={busy || !state.link} className="app-button app-button--primary min-h-11">{t.publish}</button>
      </form>
      <h4 className="text-sm font-semibold">{t.published}</h4>
      {state.announcements.length === 0 ? <p className="text-sm">{t.noMessages}</p> : <ul className="space-y-2">{state.announcements.map((m) => <li key={m.id} className="min-w-0 space-y-2 rounded-xl border bg-white p-3 text-sm">
        <p className="whitespace-pre-line break-words">{m.body}</p>
        <p className="text-xs">{new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(new Date(m.createdAt))}</p>
        <div className="flex flex-wrap gap-2">
          {live && <a className="app-button app-button--outline min-h-11" target="_blank" rel="noopener noreferrer" href={wa(fill(t.messageWhatsapp, { text: m.body, url }))}>{t.share}</a>}
          <button type="button" disabled={busy} className="app-button app-button--outline min-h-11" onClick={() => void act('deleteAnnouncement', { id: m.id })}>{t.remove}</button>
        </div>
      </li>)}</ul>}
    </div>

    <div className="space-y-2">
      <h3 className="font-semibold">{t.pollTitle}</h3>
      <p className="text-sm">{t.pollIntro}</p>
      {(editing || !poll) && <form onSubmit={savePoll} className="space-y-2" aria-label={t.pollTitle}>
        {drafts.map((d, i) => <div key={i} className="grid grid-cols-[1fr_7rem] items-end gap-2 rounded-xl border p-2 sm:grid-cols-[1fr_8rem_auto]">
          <label className="grid gap-1 text-sm">{`${t.date} ${i + 1}`}<input type="date" className="app-input min-h-11" value={d.date} onChange={(e) => setDraft(i, { date: e.target.value })} /></label>
          <label className="grid gap-1 text-sm">{t.time}<input type="time" className="app-input min-h-11" value={d.time} onChange={(e) => setDraft(i, { time: e.target.value })} /></label>
          {drafts.length > 2 && <button type="button" className="app-button app-button--outline col-span-2 min-h-11 sm:col-span-1" onClick={() => setDrafts((list) => list.filter((_, j) => j !== i))}>{t.removeDate}</button>}
        </div>)}
        <div className="flex flex-wrap gap-2">
          {drafts.length < 8 && <button type="button" className="app-button app-button--outline min-h-11" onClick={() => setDrafts((list) => [...list, { date: '', time: '' }])}>{t.addDate}</button>}
          <button type="submit" disabled={busy || !state.link} className="app-button app-button--primary min-h-11">{poll ? t.saveChanges : t.savePoll}</button>
        </div>
      </form>}
      {poll && !editing && <div className="space-y-2">
        {!poll.open && <p role="status" className="rounded-xl bg-sage-50 p-3 font-semibold">{poll.chosenOption ? fill(t.chosenOrganiser, { date: label(poll.chosenOption) }) : t.closedOrganiser}</p>}
        <ul className="space-y-2">{poll.options.map((o) => {
          const c = poll.tally[o.id] || { yes: 0, maybe: 0, no: 0 };
          return <li key={o.id} className={`min-w-0 space-y-1 rounded-xl border bg-white p-3 text-sm${poll.chosenOption === o.id ? ' border-2' : ''}`}>
            <span className="block font-semibold">{formatPollDate(locale, o)}{poll.open && poll.best === o.id ? ` · ${t.best}` : ''}</span>
            <span className="block">{fill(t.counts, c)}</span>
            {poll.open && <button type="button" disabled={busy} className="app-button app-button--outline min-h-11" onClick={() => void act('closePoll', { chosenOption: o.id })}>{t.choose}</button>}
          </li>;
        })}</ul>
        <div className="flex flex-wrap gap-2">
          {live && poll.open && <a className="app-button app-button--primary min-h-11" target="_blank" rel="noopener noreferrer" href={wa(fill(t.pollWhatsapp, { url }))}>{t.sharePoll}</a>}
          {live && !poll.open && poll.chosenOption && <a className="app-button app-button--primary min-h-11" target="_blank" rel="noopener noreferrer" href={wa(fill(t.chosenWhatsapp, { date: label(poll.chosenOption), url }))}>{t.shareChosen}</a>}
          {poll.open && <button type="button" disabled={busy} className="app-button app-button--outline min-h-11" onClick={startEditing}>{t.changeDates}</button>}
          {poll.open && <button type="button" disabled={busy} className="app-button app-button--outline min-h-11" onClick={() => void act('closePoll', { chosenOption: null })}>{t.closeWithout}</button>}
          {!poll.open && <button type="button" disabled={busy} className="app-button app-button--outline min-h-11" onClick={() => void act('reopenPoll')}>{t.reopen}</button>}
          <button type="button" disabled={busy} className="app-button app-button--outline min-h-11" onClick={() => { if (confirmDelete) void act('deletePoll'); else setConfirmDelete(true); }}>{confirmDelete ? t.confirmDelete : t.deletePoll}</button>
        </div>
        <h4 className="text-sm font-semibold">{t.votesTitle}</h4>
        {poll.votes.length === 0 ? <p className="text-sm">{t.noVotes}</p> : <ul className="space-y-1">{poll.votes.map((v) => <li key={v.id} className="min-w-0 break-words rounded-xl border p-2 text-sm">
          <span className="font-semibold">{v.name}</span>{': '}{poll.options.filter((o) => v.answers[o.id]).map((o) => `${formatPollDate(locale, o)} ${t.answer[v.answers[o.id]]}`).join(' · ')}
        </li>)}</ul>}
      </div>}
    </div>
  </section>;
}
