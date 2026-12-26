'use client';
import type { CelebrationPlan } from './model';
import { celebrationFollowUps } from './editorial';
import { editorialCopy } from './editorialCopy';
import { workspaceCopy } from './workspaceCopy';

/** Copyable reminder and thank-you messages, built only from the public plan fields. */
export default function FollowUps({ plan, locale, onNotice }: { plan: CelebrationPlan; locale: string; onNotice: (text: string) => void }) {
  const messages = celebrationFollowUps(plan, locale);
  if (!messages) return null;
  const t = editorialCopy(locale), w = workspaceCopy(locale);
  const copy = (text: string) => {
    if (!navigator.clipboard?.writeText) { onNotice(w.copyError); return; }
    void navigator.clipboard.writeText(text).then(() => onNotice(w.copied), () => onNotice(w.copyError));
  };
  const block = (title: string, text: string | null, missing: string) => <section className="grid min-w-0 gap-2"><h2>{title}</h2>
    {text ? <><p className="whitespace-pre-wrap break-words rounded-xl border p-4">{text}</p><button type="button" className="app-button app-button--outline min-h-11" onClick={() => copy(text)}>{w.copy} · {title}</button></> : <p>{missing}</p>}</section>;
  return <>{block(t.reminder, messages.reminder, t.reminderMissing)}{block(t.thanks, messages.thanks, '')}</>;
}
