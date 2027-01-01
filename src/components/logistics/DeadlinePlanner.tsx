"use client";

import { AppCard } from "@/components/ui/AppCard";
import { getUserCountrySafe } from "@/constants/geo";
import { deadlineText, fill } from "@/features/logistics/copy";
import {
  addDays, buildSchedule, effectiveRite, emptyDeadlinePlan, flags, isDay, newId, scheduleCounts, scheduleIcs,
  type DeadlineFlag, type DeadlinePlan, type PaymentInput, type Rite, type ScheduleItem, type TaskInput,
} from "@/features/logistics/deadlines";
import { currencyForCountry } from "@/lib/currency";
import { getBrowserClient } from "@/lib/supabaseBrowser";
import { AlertTriangle, CalendarClock, CalendarDays, CalendarPlus, CheckCircle2, Church, Landmark, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type SaveState = "idle" | "saving" | "saved" | "error";
type Mode = "loading" | "ready" | "local";
type Filter = "open" | "all" | "done";

const input = "min-h-11 w-full rounded-xl border border-border bg-bg px-3";
// Small text links inside a line: the global 44px touch size would stretch the row.
const inlineLink = { minHeight: 0, minWidth: 0 } as const;

function todayDay() {
  return new Date().toISOString().slice(0, 10);
}
function daysBetween(from: string, to: string) {
  return Math.round((new Date(`${to}T00:00:00Z`).getTime() - new Date(`${from}T00:00:00Z`).getTime()) / 86_400_000);
}

export default function DeadlinePlanner() {
  const locale = useLocale();
  const c = deadlineText(locale);
  // Read once in the browser: amounts are shown only after the plan has loaded.
  const [currency] = useState(() => (typeof document === "undefined" ? "EUR" : currencyForCountry(getUserCountrySafe())));
  const money = useCallback((value: number) => new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 0, useGrouping: "always" }).format(value), [currency, locale]);
  const day = useCallback((value: string) => new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`)), [locale]);

  const [mode, setMode] = useState<Mode>("loading");
  const [plan, setPlan] = useState<DeadlinePlan>(emptyDeadlinePlan);
  const [weddingDate, setWeddingDate] = useState<string | null>(null);
  const [cardRite, setCardRite] = useState<string | null>(null);
  const [shuttleRuns, setShuttleRuns] = useState(0);
  const [payments, setPayments] = useState<PaymentInput[]>([]);
  const [tasks, setTasks] = useState<TaskInput[]>([]);
  const [filter, setFilter] = useState<Filter>("open");
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [draft, setDraft] = useState({ label: "", due: "" });
  const dirty = useRef(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const today = todayDay();

  const token = useCallback(async () => {
    const { data } = await getBrowserClient().auth.getSession();
    return data.session?.access_token ?? null;
  }, []);

  const load = useCallback(async () => {
    try {
      const jwt = await token();
      if (!jwt) { setMode("local"); return; }
      const headers = { Authorization: `Bearer ${jwt}` };
      const [res, tl, pr, ex] = await Promise.all([
        fetch("/api/my/logistics/deadlines", { headers, cache: "no-store" }),
        fetch("/api/my/timeline", { headers, cache: "no-store" }).catch(() => null),
        fetch("/api/payment-reminders", { headers, cache: "no-store" }).catch(() => null),
        fetch("/api/my/expenses", { headers, cache: "no-store" }).catch(() => null),
      ]);
      if (!res.ok) { setMode("local"); return; }
      const json = await res.json();
      const date = typeof json.event?.date === "string" ? json.event.date.slice(0, 10) : null;
      setWeddingDate(date && isDay(date) ? date : null);
      setCardRite(json.cardRite ?? null);
      setShuttleRuns(Number(json.shuttleRuns) || 0);
      setPlan(json.plan ?? emptyDeadlinePlan());
      if (tl?.ok) {
        const items = ((await tl.json()).items || []) as { id: string; title?: string; days_before?: number | null; completed?: boolean | null }[];
        setTasks(items.filter((i) => typeof i.days_before === "number").map((i) => ({ id: String(i.id), label: String(i.title || ""), daysBefore: Number(i.days_before), completed: Boolean(i.completed) })));
      }
      if (pr?.ok) {
        const reminders = ((await pr.json()).reminders || []) as { id: string; expenseId: string; amount: number; dueDate: string; isPaid: boolean; notes?: string | null }[];
        const expenses = ex?.ok ? ((await ex.json()).expenses || []) as { id: string; description?: string; supplier?: string; category?: string }[] : [];
        const label = new Map(expenses.map((e) => [e.id, [e.supplier, e.description || e.category].filter(Boolean).join(" · ")]));
        setPayments(reminders.map((r) => ({ id: String(r.id), label: label.get(r.expenseId) || r.notes || "", amount: Number(r.amount) || 0, dueDate: String(r.dueDate).slice(0, 10), isPaid: Boolean(r.isPaid) })));
      }
      setMode("ready");
    } catch {
      setMode("local");
    }
  }, [token]);

  // load() only sets state after its first await: reading the server is the external system here.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

  const save = useCallback(async (next: DeadlinePlan) => {
    if (mode !== "ready") return;
    setSaveState("saving");
    try {
      const jwt = await token();
      const res = await fetch("/api/my/logistics/deadlines", {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...(jwt ? { Authorization: `Bearer ${jwt}` } : {}) },
        body: JSON.stringify({ plan: next }),
      });
      setSaveState(res.ok ? "saved" : "error");
    } catch {
      setSaveState("error");
    }
  }, [mode, token]);

  useEffect(() => {
    if (!dirty.current) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => { dirty.current = false; void save(plan); }, 700);
    return () => { if (saveTimer.current) clearTimeout(saveTimer.current); };
  }, [plan, save]);

  const update = (change: (p: DeadlinePlan) => DeadlinePlan) => {
    dirty.current = true;
    setPlan((p) => change(p));
  };

  const rite = effectiveRite(plan, cardRite);
  const schedule = useMemo(() => buildSchedule({ plan, weddingDate, cardRite, hasShuttles: shuttleRuns > 0, payments, tasks, today }), [plan, weddingDate, cardRite, shuttleRuns, payments, tasks, today]);
  const counts = scheduleCounts(schedule);
  const visible = schedule.filter((i) => filter === "all" || (filter === "done" ? i.done : !i.done));

  function toggle(item: ScheduleItem, done: boolean) {
    if (item.source === "template" && item.key) {
      const key = item.key;
      update((p) => ({ ...p, done: done ? [...new Set([...p.done, key])] : p.done.filter((k) => k !== key) }));
    } else if (item.source === "custom") {
      const id = item.id.slice(4);
      update((p) => ({ ...p, custom: p.custom.map((x) => x.id === id ? { ...x, done } : x) }));
    }
  }

  function titleOf(item: ScheduleItem) {
    return item.key ? c.items[item.key] : item.label || "—";
  }

  function downloadIcs() {
    const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
    const ics = scheduleIcs(schedule.filter((i) => !i.done).map((i) => ({ id: i.id, title: titleOf(i), due: i.due })), stamp);
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = c.calendarName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function addCustom() {
    const label = draft.label.trim();
    if (!label || !isDay(draft.due)) return;
    update((p) => ({ ...p, custom: [...p.custom, { id: newId("own"), label: label.slice(0, 200), due: draft.due, done: false }].slice(0, 100) }));
    setDraft({ label: "", due: "" });
  }

  if (mode === "loading") return <p role="status" aria-live="polite" className="p-6 text-muted-fg">{c.loading}</p>;

  const toGo = weddingDate ? daysBetween(today, weddingDate) : null;
  const statusStyle: Record<ScheduleItem["status"], string> = {
    overdue: "border-red-300 bg-red-50",
    soon: "border-amber-300 bg-amber-50",
    later: "border-border bg-bg",
    notYet: "border-border bg-bg",
    done: "border-border bg-muted/40",
  };

  return (
    <div className="space-y-5">
      <AppCard padding="lg">
        <div className="flex items-start gap-3">
          <span className="app-page-header__icon"><CalendarClock size={22} aria-hidden /></span>
          <div className="min-w-0 flex-1">
            <p className="app-eyebrow">{c.eyebrow}</p>
            <h1 className="text-2xl font-semibold">{c.title}</h1>
            <p className="mt-1 text-sm text-muted-fg">{c.intro}</p>
            {weddingDate && <p className="mt-2 text-sm font-semibold"><CalendarDays className="mr-1 inline" size={16} aria-hidden />{fill(c.weddingOn, { date: day(weddingDate) })}{toGo !== null && toGo > 0 ? ` · ${fill(c.daysToGo, { n: toGo })}` : ""}</p>}
          </div>
          {mode === "ready" && saveState !== "idle" && (
            <span role="status" aria-live="polite" className={`shrink-0 text-xs ${saveState === "error" ? "text-red-700" : "text-muted-fg"}`}>
              {saveState === "saving" ? c.saving : saveState === "saved" ? c.saved : c.saveError}
            </span>
          )}
        </div>
        {mode === "local" && <p className="mt-4 rounded-xl bg-muted p-3 text-sm">{c.loginNeeded}</p>}
        {mode === "ready" && !weddingDate && (
          <p className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            <span className="flex-1">{c.noDate}</span>
            <Link href={`/${locale}/dashboard`} className="min-h-11 content-center rounded-full border border-amber-400 bg-white px-4 font-medium">{c.setDate}</Link>
          </p>
        )}
        {mode === "ready" && (
          <dl className="mt-6 grid grid-cols-2 gap-3 text-sm lg:grid-cols-4" data-testid="deadline-counts">
            <div className={`rounded-2xl border p-4 ${counts.overdue > 0 ? "border-red-300 bg-red-50" : "border-border bg-bg"}`}><dt className="text-xs font-medium uppercase tracking-wide text-muted-fg">{c.counts.overdue}</dt><dd className="mt-1 text-xl font-semibold tabular-nums">{counts.overdue}</dd></div>
            <div className="rounded-2xl border border-border bg-bg p-4"><dt className="text-xs font-medium uppercase tracking-wide text-muted-fg">{c.counts.soon}</dt><dd className="mt-1 text-xl font-semibold tabular-nums">{counts.soon}</dd></div>
            <div className="rounded-2xl border border-border bg-bg p-4"><dt className="text-xs font-medium uppercase tracking-wide text-muted-fg">{c.counts.done}</dt><dd className="mt-1 text-xl font-semibold tabular-nums">{counts.done} <span className="text-sm font-normal text-muted-fg">/ {counts.total}</span></dd></div>
            <div className="rounded-2xl border border-border bg-bg p-4"><dt className="text-xs font-medium uppercase tracking-wide text-muted-fg">{c.counts.payments}</dt><dd className="mt-1 text-xl font-semibold tabular-nums">{money(counts.paymentsDue)}</dd><dd className="mt-1 text-xs"><Link className="underline underline-offset-2" href={`/${locale}/spese`}>{c.openPayments}</Link></dd></div>
          </dl>
        )}
      </AppCard>

      {mode === "ready" && (
        <AppCard padding="lg">
          <h2 className="text-lg font-semibold">{c.rite.title}</h2>
          <p className="mt-1 text-sm text-muted-fg">{c.rite.intro}</p>
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={c.rite.title}>
            {(["religious", "civil"] as Rite[]).map((r) => (
              <button key={r} type="button" aria-pressed={rite === r} onClick={() => update((p) => ({ ...p, rite: r }))}
                className={`min-h-11 rounded-full border px-5 text-sm font-medium transition-colors ${rite === r ? "border-primary bg-primary text-white" : "border-border bg-white hover:border-primary/50"}`}>
                {r === "religious" ? <Church className="mr-1.5 inline" size={16} aria-hidden /> : <Landmark className="mr-1.5 inline" size={16} aria-hidden />}{c.rite[r]}
              </button>
            ))}
          </div>
          {!rite && <p className="mt-2 text-sm text-amber-900">{c.rite.choose}</p>}
          {rite && !plan.rite && <p className="mt-2 text-xs text-muted-fg">{c.rite.fromCard}</p>}
          <h3 className="mt-5 text-sm font-semibold">{c.options.title}</h3>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {flags.map((f: DeadlineFlag) => (
              <label key={f} className="flex min-h-11 items-start gap-2 rounded-xl border border-border p-3 text-sm">
                <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0" checked={plan.flags.includes(f)} onChange={(e) => update((p) => ({ ...p, flags: e.target.checked ? [...new Set([...p.flags, f])] : p.flags.filter((x) => x !== f) }))} />
                <span>{c.options[f]}</span>
              </label>
            ))}
          </div>
        </AppCard>
      )}

      {mode === "ready" && (
        <AppCard padding="lg">
          <div className="flex flex-wrap items-center gap-2">
            <nav aria-label={c.title} className="flex flex-1 gap-2 overflow-x-auto pb-1">
              {(["open", "all", "done"] as Filter[]).map((f) => (
                <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}
                  className={`min-h-11 shrink-0 rounded-full border px-5 text-sm font-medium transition-colors ${filter === f ? "border-primary bg-primary text-white" : "border-border bg-white hover:border-primary/50"}`}>
                  {c.filters[f]}
                </button>
              ))}
            </nav>
            <button type="button" disabled={schedule.every((i) => i.done)} onClick={downloadIcs} className="min-h-11 rounded-full border border-border px-4 text-sm font-medium disabled:opacity-50"><CalendarPlus className="mr-1 inline" size={16} aria-hidden />{c.calendar}</button>
          </div>

          {visible.length === 0 && <p className="mt-4 text-sm text-muted-fg">{c.empty}</p>}
          <ul className="mt-4 space-y-2" data-testid="deadline-list">
            {visible.map((item) => {
              const editable = item.source === "template" || item.source === "custom";
              const late = item.status === "overdue" ? daysBetween(item.due, today) : 0;
              const left = daysBetween(today, item.due);
              const when = item.status === "overdue" ? fill(c.lateBy, { n: late }) : left === 0 ? c.today : left > 0 ? fill(c.inDays, { n: left }) : "";
              const inputId = `deadline-${item.id.replace(/[^A-Za-z0-9_-]/g, "-")}`;
              return (
                <li key={item.id} className={`flex items-start gap-3 rounded-xl border p-3 ${statusStyle[item.status]}`} data-status={item.status}>
                  {editable
                    ? <input id={inputId} type="checkbox" className="mt-1 h-5 w-5 shrink-0" checked={item.done} onChange={(e) => toggle(item, e.target.checked)} />
                    : <span className="mt-1 h-5 w-5 shrink-0 text-center" aria-hidden>{item.done ? <CheckCircle2 size={18} className="text-primary" /> : item.status === "overdue" ? <AlertTriangle size={18} className="text-red-700" /> : <CalendarDays size={18} className="text-muted-fg" />}</span>}
                  <div className="min-w-0 flex-1">
                    <label htmlFor={editable ? inputId : undefined} className={`block text-sm ${item.done ? "text-muted-fg line-through" : ""}`}>
                      {titleOf(item)}{item.amount ? <strong className="ml-1 tabular-nums">{money(item.amount)}</strong> : null}
                    </label>
                    <p className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-xs text-muted-fg">
                      <span className="font-medium text-fg">{fill(c.due, { date: day(item.due) })}</span>
                      {!item.done && when && <span className={item.status === "overdue" ? "font-medium text-red-700" : ""}>{when}</span>}
                      {item.notBefore && !item.done && <span>· {fill(c.notBefore, { date: day(item.notBefore) })}</span>}
                      <span>· {c.groups[item.group]}</span>
                      {item.source === "task" && <Link className="underline" style={inlineLink} href={`/${locale}/timeline`}>{c.openTimeline}</Link>}
                      {item.source === "payment" && <Link className="underline" style={inlineLink} href={`/${locale}/spese`}>{c.openPayments}</Link>}
                      {item.group === "shuttles" && <Link className="underline" style={inlineLink} href={`/${locale}/invitati/navette`}>{c.openShuttles}</Link>}
                    </p>
                  </div>
                  {item.source === "custom" && (
                    <button type="button" aria-label={`${c.remove} ${titleOf(item)}`} onClick={() => update((p) => ({ ...p, custom: p.custom.filter((x) => `own:${x.id}` !== item.id) }))} className="min-h-11 shrink-0 rounded-full border border-border bg-white px-3"><Trash2 size={16} aria-hidden /></button>
                  )}
                </li>
              );
            })}
          </ul>

          <form className="mt-5 grid gap-3 border-t border-border pt-4 sm:grid-cols-[2fr_1fr_auto] sm:items-end" onSubmit={(e) => { e.preventDefault(); addCustom(); }}>
            <label className="text-xs font-medium">{c.customLabel}<input className={`${input} mt-1`} maxLength={200} value={draft.label} onChange={(e) => setDraft((d) => ({ ...d, label: e.target.value }))} /></label>
            <label className="text-xs font-medium">{c.customDue}<input className={`${input} mt-1`} type="date" value={draft.due} min={weddingDate ? addDays(weddingDate, -730) : undefined} onChange={(e) => setDraft((d) => ({ ...d, due: e.target.value }))} /></label>
            <button type="submit" disabled={!draft.label.trim() || !isDay(draft.due) || plan.custom.length >= 100} className="min-h-11 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50"><Plus className="mr-1 inline" size={16} aria-hidden />{c.addCustom}</button>
          </form>
        </AppCard>
      )}

      <p className="text-xs text-muted-fg">{c.check}</p>
      <p className="text-xs text-muted-fg">{c.sources}</p>
    </div>
  );
}
