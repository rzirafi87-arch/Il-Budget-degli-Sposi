"use client";

import { AppCard } from "@/components/ui/AppCard";
import { fill, honeymoonText } from "@/features/honeymoon/copy";
import {
  BUDGET_CATEGORY, OFFICIAL_TRAVEL_INFO, budgetSubcategory, costKinds, costStatuses, defaultDeparture, destinationFor,
  destinationName, documentChecklist, emptyHoneymoonPlan, newId, planTotals, styles, suggestDestinations,
  type CostKind, type CostStatus, type DocKey, type HoneymoonCost, type HoneymoonPlan, type HoneymoonStop, type HoneymoonStyle,
} from "@/features/honeymoon/model";
import { canonicalGiftType } from "@/lib/giftTypes";
import { getBrowserClient } from "@/lib/supabaseBrowser";
import { AlertTriangle, CalendarDays, Check, CheckCircle2, Coins, Compass, FileCheck2, Gift, MapPin, Plane, Plus, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type Tab = "trip" | "ideas" | "plan" | "docs" | "gifts";
type SaveState = "idle" | "saving" | "saved" | "error";
type Mode = "loading" | "ready" | "local";
type GiftRow = { id: string; type: string; name: string; targetAmount: number | null; status: string };
type ExpenseRow = { id: string; category?: string; amount?: number; committed?: number; status?: string };

const input = "min-h-11 w-full rounded-xl border border-border bg-bg px-3";
const tabs: Tab[] = ["trip", "ideas", "plan", "docs", "gifts"];

function today() {
  return new Date().toISOString().slice(0, 10);
}

export default function HoneymoonPlanner() {
  const locale = useLocale();
  const c = honeymoonText(locale);
  const money = useCallback((value: number) => new Intl.NumberFormat(locale, { style: "currency", currency: "EUR", maximumFractionDigits: 0, useGrouping: "always" }).format(value), [locale]);
  const day = useCallback((value: string) => new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`)), [locale]);

  const [mode, setMode] = useState<Mode>("loading");
  const [tab, setTab] = useState<Tab>("trip");
  const [plan, setPlan] = useState<HoneymoonPlan>(emptyHoneymoonPlan);
  const [eventDate, setEventDate] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [expenses, setExpenses] = useState<ExpenseRow[]>([]);
  const [gifts, setGifts] = useState<GiftRow[] | null>(null);
  const [giftTarget, setGiftTarget] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [busyCost, setBusyCost] = useState<string | null>(null);
  const dirty = useRef(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const token = useCallback(async () => {
    const { data } = await getBrowserClient().auth.getSession();
    return data.session?.access_token ?? null;
  }, []);

  const loadSide = useCallback(async (jwt: string) => {
    const headers = { Authorization: `Bearer ${jwt}` };
    const [exp, gl] = await Promise.all([
      fetch("/api/my/expenses", { headers, cache: "no-store" }).catch(() => null),
      fetch("/api/my/gift-list", { headers, cache: "no-store" }).catch(() => null),
    ]);
    if (exp?.ok) setExpenses(((await exp.json()).expenses || []) as ExpenseRow[]);
    if (gl?.ok) setGifts((((await gl.json()).items || []) as GiftRow[]).filter((g) => canonicalGiftType(g.type) === "honeymoon"));
    else setGifts(null);
  }, []);

  const load = useCallback(async () => {
    setMode("loading");
    try {
      const jwt = await token();
      if (!jwt) { setMode("local"); return; }
      const res = await fetch("/api/my/honeymoon", { headers: { Authorization: `Bearer ${jwt}` }, cache: "no-store" });
      if (!res.ok) { setMode("local"); return; }
      const json = await res.json();
      const date: string | null = json.event?.date ?? null;
      setEventDate(date);
      setPlan(json.plan ?? { ...emptyHoneymoonPlan(), departure: defaultDeparture(date) });
      setMode("ready");
      void loadSide(jwt);
    } catch {
      setMode("local");
    }
  }, [loadSide, token]);

  useEffect(() => { void load(); }, [load]);

  const save = useCallback(async (next: HoneymoonPlan) => {
    if (mode !== "ready") return;
    setSaveState("saving");
    try {
      const jwt = await token();
      const res = await fetch("/api/my/honeymoon", {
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
    saveTimer.current = setTimeout(() => { dirty.current = false; void save(plan); }, 900);
    return () => { if (saveTimer.current) clearTimeout(saveTimer.current); };
  }, [plan, save]);

  const update = (change: (p: HoneymoonPlan) => HoneymoonPlan) => {
    dirty.current = true;
    setPlan((p) => change(p));
  };

  const totals = planTotals(plan);
  const inBudget = useMemo(() => expenses.filter((e) => e.category === BUDGET_CATEGORY && e.status !== "rejected").reduce((s, e) => s + Number(e.committed || e.amount || 0), 0), [expenses]);
  const giftTotal = (gifts ?? []).filter((g) => g.status !== "archived").reduce((s, g) => s + Number(g.targetAmount || 0), 0);
  const suggestions = useMemo(() => suggestDestinations(plan), [plan]);
  const docs = useMemo(() => documentChecklist(plan, today()), [plan]);
  const docsLate = docs.filter((d) => d.overdue).length;

  function addDestination(destId: string) {
    const d = destinationFor(destId);
    if (!d) return;
    const name = destinationName(d, locale);
    update((p) => {
      if (p.destinationIds.includes(destId)) return p;
      const stopId = newId("stop");
      const nights = p.stops.length === 0 ? Math.max(p.days - 1, 1) : 3;
      const flight: HoneymoonCost = { id: newId("cost"), kind: "flight", label: fill(c.plan.flightLabel, { place: name }), amount: d.flightsCouple, status: "estimate", stopId, expenseId: null };
      const stay: HoneymoonCost = { id: newId("cost"), kind: "stay", label: name, amount: Math.round(d.dailyCouple * nights * 0.55 / 10) * 10, status: "estimate", stopId, expenseId: null };
      return { ...p, destinationIds: [...p.destinationIds, destId], stops: [...p.stops, { id: stopId, place: name, nights, note: "" }], costs: [...p.costs, flight, stay] };
    });
    setTab("plan");
  }

  function setStop(id: string, patch: Partial<HoneymoonStop>) {
    update((p) => ({ ...p, stops: p.stops.map((s) => s.id === id ? { ...s, ...patch } : s) }));
  }
  function removeStop(id: string) {
    update((p) => ({ ...p, stops: p.stops.filter((s) => s.id !== id), costs: p.costs.map((x) => x.stopId === id ? { ...x, stopId: null } : x) }));
  }
  function setCost(id: string, patch: Partial<HoneymoonCost>) {
    update((p) => ({ ...p, costs: p.costs.map((x) => x.id === id ? { ...x, ...patch } : x) }));
  }

  async function costToBudget(cost: HoneymoonCost) {
    if (cost.expenseId || busyCost) return;
    setBusyCost(cost.id);
    setNotice(null);
    try {
      const jwt = await token();
      const res = await fetch("/api/my/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(jwt ? { Authorization: `Bearer ${jwt}` } : {}) },
        body: JSON.stringify({
          category: BUDGET_CATEGORY, subcategory: budgetSubcategory(cost.kind), supplier: "",
          description: cost.label || c.kinds[cost.kind], amount: cost.amount, spendType: "common",
          status: cost.status === "paid" ? "approved" : "pending", date: today(), notes: c.eyebrow, fromDashboard: false,
        }),
      });
      const json = await res.json().catch(() => ({}));
      const expenseId = json?.expense?.id;
      if (!res.ok || typeof expenseId !== "string") throw new Error("EXPENSE_CREATE_FAILED");
      setCost(cost.id, { expenseId });
      setExpenses((list) => [...list, { id: expenseId, category: BUDGET_CATEGORY, amount: cost.amount, committed: cost.amount, status: cost.status === "paid" ? "approved" : "pending" }]);
    } catch {
      setNotice(c.plan.toBudgetError);
    } finally {
      setBusyCost(null);
    }
  }

  async function addGift() {
    setNotice(null);
    try {
      const jwt = await token();
      const target = Number(giftTarget);
      const res = await fetch("/api/my/gift-list", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(jwt ? { Authorization: `Bearer ${jwt}` } : {}) },
        body: JSON.stringify({ type: "honeymoon", name: c.gifts.addName, targetAmount: Number.isFinite(target) && target > 0 ? target : null, priority: "high", status: "wanted" }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.item) throw new Error("GIFT_CREATE_FAILED");
      setGifts((list) => [json.item as GiftRow, ...(list ?? [])]);
      setGiftTarget("");
      setNotice(c.gifts.added);
    } catch {
      setNotice(c.gifts.error);
    }
  }

  const months = (list: number[]) => list.map((m) => c.months[m - 1]).join(", ");

  if (mode === "loading") return <p role="status" aria-live="polite" className="p-6 text-muted-fg">{c.loading}</p>;

  return (
    <div className="space-y-5">
      <AppCard padding="lg">
        <div className="flex items-start gap-3">
          <span className="app-page-header__icon"><Plane size={22} aria-hidden /></span>
          <div className="min-w-0 flex-1">
            <p className="app-eyebrow">{c.eyebrow}</p>
            <h1 className="text-2xl font-semibold">{c.title}</h1>
            <p className="mt-1 text-sm text-muted-fg">{c.intro}</p>
          </div>
          {mode === "ready" && saveState !== "idle" && (
            <span role="status" aria-live="polite" className={`shrink-0 text-xs ${saveState === "error" ? "text-red-700" : "text-muted-fg"}`}>
              {saveState === "saving" ? c.saving : saveState === "saved" ? c.saved : c.saveError}
            </span>
          )}
        </div>
        {mode === "local" && <p className="mt-4 rounded-xl bg-muted p-3 text-sm">{c.loginNeeded}</p>}
        <dl className="mt-6 grid grid-cols-2 gap-3 text-sm lg:grid-cols-4">
          <div className="rounded-2xl border border-border bg-bg p-4"><dt className="text-xs font-medium uppercase tracking-wide text-muted-fg">{c.summary.budget}</dt><dd className="mt-1 text-xl font-semibold tabular-nums">{plan.budget ? money(plan.budget) : "—"}</dd></div>
          <div className="rounded-2xl border border-border bg-bg p-4"><dt className="text-xs font-medium uppercase tracking-wide text-muted-fg">{c.summary.planned}</dt><dd className="mt-1 text-xl font-semibold tabular-nums">{money(totals.planned)}</dd><dd className="mt-1 text-xs text-muted-fg">{c.summary.booked}: {money(totals.booked)}</dd></div>
          <div className="rounded-2xl border border-border bg-bg p-4"><dt className="text-xs font-medium uppercase tracking-wide text-muted-fg">{c.summary.inBudget}</dt><dd className="mt-1 text-xl font-semibold tabular-nums">{money(inBudget)}</dd><dd className="mt-1 text-xs"><Link className="underline underline-offset-2" href={`/${locale}/budget`}>{c.summary.openBudget}</Link></dd></div>
          <div className="rounded-2xl border border-border bg-bg p-4"><dt className="text-xs font-medium uppercase tracking-wide text-muted-fg">{c.summary.gifts}</dt><dd className="mt-1 text-xl font-semibold tabular-nums">{money(giftTotal)}</dd></div>
        </dl>
        {plan.budget ? (
          <div className="mt-5" data-testid="honeymoon-progress">
            <div className="h-2.5 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${c.summary.planned}: ${money(totals.planned)} / ${money(plan.budget)}`}>
              <div className="flex h-full">
                <div className="h-full bg-primary" style={{ width: `${Math.min(100, (totals.booked / plan.budget) * 100)}%` }} />
                <div className="h-full bg-primary/40" style={{ width: `${Math.max(0, Math.min(100, (totals.planned - totals.booked) / plan.budget * 100))}%` }} />
              </div>
            </div>
          </div>
        ) : null}
        <p className={`mt-3 text-base font-semibold ${totals.remaining !== null && totals.remaining < 0 ? "text-red-700" : ""}`} data-testid="honeymoon-remaining">
          {totals.remaining === null ? <span className="text-sm font-normal text-muted-fg">{c.summary.noBudget}</span> : totals.remaining >= 0 ? `${c.summary.left}: ${money(totals.remaining)}` : `${c.summary.over} ${money(-totals.remaining)}`}
        </p>
      </AppCard>

      <nav aria-label={c.eyebrow} className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((key) => (
          <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)}
            className={`min-h-11 shrink-0 rounded-full border px-5 text-sm font-medium transition-colors ${tab === key ? "border-primary bg-primary text-white" : "border-border bg-white hover:border-primary/50"}`}>
            {c.tabs[key]}{key === "docs" && docsLate > 0 ? ` (${docsLate})` : ""}
          </button>
        ))}
      </nav>

      {notice && <p role="status" className="rounded-xl bg-muted p-3 text-sm">{notice}</p>}

      {tab === "trip" && (
        <AppCard padding="lg">
          <h2 className="text-xl font-semibold">{c.trip.title}</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium">{c.trip.budget}<span className="relative mt-1 flex"><Coins className="pointer-events-none absolute left-3 top-3 text-muted-fg" size={18} aria-hidden /><input className={`${input} pl-10`} type="number" min="0" inputMode="decimal" value={plan.budget ?? ""} onChange={(e) => { const v = e.target.value === "" ? null : Math.max(0, Math.min(1_000_000, Number(e.target.value) || 0)); update((p) => ({ ...p, budget: v })); }} /></span></label>
            <label className="text-sm font-medium">{c.trip.departure}<span className="relative mt-1 flex"><CalendarDays className="pointer-events-none absolute left-3 top-3 text-muted-fg" size={18} aria-hidden /><input className={`${input} pl-10`} type="date" value={plan.departure ?? ""} onChange={(e) => update((p) => ({ ...p, departure: e.target.value || null }))} /></span>{eventDate && <span className="mt-1 block text-xs font-normal text-muted-fg">{c.trip.departureHint}</span>}</label>
            <label className="text-sm font-medium">{c.trip.days}<input className={`${input} mt-1`} type="number" min="1" max="90" value={plan.days} onChange={(e) => update((p) => ({ ...p, days: Math.max(1, Math.min(90, Math.round(Number(e.target.value) || 1))) }))} /></label>
            <label className="text-sm font-medium">{c.trip.style}<span className="relative mt-1 flex"><Compass className="pointer-events-none absolute left-3 top-3 text-muted-fg" size={18} aria-hidden /><select className={`${input} pl-10`} value={plan.style} onChange={(e) => update((p) => ({ ...p, style: e.target.value as HoneymoonStyle }))}>{styles.map((s) => <option key={s} value={s}>{c.styles[s]}</option>)}</select></span></label>
          </div>
          <button type="button" onClick={() => setTab("ideas")} className="mt-5 min-h-11 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">{c.tabs.ideas} →</button>
        </AppCard>
      )}

      {tab === "ideas" && (
        <AppCard padding="lg">
          <h2 className="text-xl font-semibold">{c.ideas.title}</h2>
          <p className="mt-1 text-sm text-muted-fg">{c.ideas.intro}</p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {suggestions.map(({ destination: d, estimate, inSeason, withinBudget, styleMatch, popular, topForMonth }) => {
              const added = plan.destinationIds.includes(d.id);
              return (
                <li key={d.id} className="flex flex-col gap-1 rounded-2xl border border-border bg-bg p-5">
                  <h3 className="text-lg font-semibold leading-snug">{destinationName(d, locale)}</h3>
                  <p className="mt-1 text-sm">{c.ideas.estimate}: <strong>{money(estimate)}</strong> · {c.ideas.flight} ~{new Intl.NumberFormat(locale).format(d.flightHours)} h</p>
                  <p className="text-xs text-muted-fg">{c.ideas.months}: {months([...d.bestMonths].sort((a, b) => a - b))}</p>
                  <ul className="mt-3 flex flex-wrap gap-1.5 text-xs">
                    {popular && <li className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 font-medium !text-white"><Star size={12} aria-hidden />{c.ideas.popular}</li>}
                    {topForMonth && <li className="inline-flex items-center gap-1 rounded-full border border-primary/40 px-2.5 py-1 font-medium text-primary"><CalendarDays size={12} aria-hidden />{c.ideas.topForMonth}</li>}
                    <li className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 ${inSeason ? "border-border text-fg" : "border-amber-300 bg-amber-50 text-amber-900"}`}>{inSeason ? <Check size={12} aria-hidden /> : <AlertTriangle size={12} aria-hidden />}{inSeason ? c.ideas.inSeason : c.ideas.offSeason}</li>
                    {withinBudget !== null && <li className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 ${withinBudget ? "border-border text-fg" : "border-red-300 bg-red-50 text-red-900"}`}>{withinBudget ? <Check size={12} aria-hidden /> : <AlertTriangle size={12} aria-hidden />}{withinBudget ? c.ideas.within : c.ideas.above}</li>}
                    {styleMatch && <li className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-fg"><Check size={12} aria-hidden />{c.ideas.style}</li>}
                  </ul>
                  <div className="h-3" aria-hidden />
                  <button type="button" disabled={added} onClick={() => addDestination(d.id)} className={`mt-auto min-h-11 self-start rounded-full px-4 text-sm font-medium ${added ? "bg-muted text-muted-fg" : "border border-primary text-primary hover:bg-primary hover:text-white"}`}>
                    {added ? <><CheckCircle2 className="mr-1 inline" size={16} aria-hidden />{c.ideas.added}</> : <><Plus className="mr-1 inline" size={16} aria-hidden />{c.ideas.add}</>}
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-xs text-muted-fg">{c.ideas.disclaimer}</p>
          <p className="mt-1 text-xs text-muted-fg">{c.ideas.sources}</p>
        </AppCard>
      )}

      {tab === "plan" && (
        <>
          <AppCard padding="lg">
            <h2 className="text-xl font-semibold"><MapPin className="mr-2 inline" size={20} aria-hidden />{c.plan.stopsTitle}</h2>
            <p className="mt-1 text-sm text-muted-fg">{c.plan.stopsIntro}</p>
            {plan.stops.length === 0 && <p className="mt-4 text-sm">{c.plan.empty}</p>}
            <ul className="mt-4 space-y-3">
              {plan.stops.map((s, i) => (
                <li key={s.id} className="grid grid-cols-[1fr_auto] items-end gap-3 rounded-2xl border border-border bg-bg p-4 sm:grid-cols-[3fr_6rem_2fr_auto]">
                  <label className="col-span-2 text-xs font-medium sm:col-span-1">{i + 1}. {c.plan.place}<input className={`${input} mt-1`} maxLength={200} value={s.place} onChange={(e) => setStop(s.id, { place: e.target.value })} /></label>
                  <label className="text-xs font-medium">{c.plan.nights}<input className={`${input} mt-1`} type="number" min="0" max="90" value={s.nights} onChange={(e) => setStop(s.id, { nights: Math.max(0, Math.min(90, Math.round(Number(e.target.value) || 0))) })} /></label>
                  <label className="order-4 col-span-2 text-xs font-medium sm:order-none sm:col-span-1">{c.plan.note}<input className={`${input} mt-1`} maxLength={500} value={s.note} onChange={(e) => setStop(s.id, { note: e.target.value })} /></label>
                  <button type="button" aria-label={`${c.plan.remove} ${s.place}`} onClick={() => removeStop(s.id)} className="order-3 min-h-11 rounded-full border border-border px-3 sm:order-none"><Trash2 size={16} aria-hidden /></button>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button type="button" disabled={plan.stops.length >= 30} onClick={() => update((p) => ({ ...p, stops: [...p.stops, { id: newId("stop"), place: c.plan.place, nights: 1, note: "" }] }))} className="min-h-11 rounded-full border border-border px-4 text-sm font-medium"><Plus className="mr-1 inline" size={16} aria-hidden />{c.plan.addStop}</button>
              {plan.stops.length > 0 && <span className={`text-sm ${totals.nights > plan.days ? "text-red-700" : "text-muted-fg"}`}>{fill(c.plan.nightsCheck, { nights: totals.nights, days: plan.days })}</span>}
            </div>
          </AppCard>

          <AppCard padding="lg">
            <h2 className="text-xl font-semibold"><Coins className="mr-2 inline" size={20} aria-hidden />{c.plan.costsTitle}</h2>
            <p className="mt-1 text-sm text-muted-fg">{c.plan.costsIntro}</p>
            <ul className="mt-4 space-y-3">
              {plan.costs.map((x) => (
                <li key={x.id} className="grid gap-3 rounded-2xl border border-border bg-bg p-4 sm:grid-cols-12 sm:items-end">
                  <label className="text-xs font-medium sm:col-span-3">{c.plan.kind}<select className={`${input} mt-1`} value={x.kind} onChange={(e) => setCost(x.id, { kind: e.target.value as CostKind })}>{costKinds.map((k) => <option key={k} value={k}>{c.kinds[k]}</option>)}</select></label>
                  <label className="text-xs font-medium sm:col-span-6">{c.plan.label}<input className={`${input} mt-1`} maxLength={200} value={x.label} onChange={(e) => setCost(x.id, { label: e.target.value })} /></label>
                  <label className="text-xs font-medium sm:col-span-3">{c.plan.amount}<input className={`${input} mt-1 tabular-nums`} type="number" min="0" inputMode="decimal" value={x.amount} onChange={(e) => setCost(x.id, { amount: Math.max(0, Math.min(1_000_000, Number(e.target.value) || 0)) })} /></label>
                  <label className="text-xs font-medium sm:col-span-3">{c.plan.status}<select className={`${input} mt-1`} value={x.status} onChange={(e) => setCost(x.id, { status: e.target.value as CostStatus })}>{costStatuses.map((st) => <option key={st} value={st}>{c.statuses[st]}</option>)}</select></label>
                  <label className="text-xs font-medium sm:col-span-5">{c.plan.stop}<select className={`${input} mt-1`} value={x.stopId ?? ""} onChange={(e) => setCost(x.id, { stopId: e.target.value || null })}><option value="">{c.plan.noStop}</option>{plan.stops.map((s) => <option key={s.id} value={s.id}>{s.place}</option>)}</select></label>
                  <div className="flex flex-wrap items-center gap-2 sm:col-span-4 sm:justify-end">
                    {mode === "ready" && (x.expenseId
                      ? <span className="inline-flex min-h-11 items-center rounded-full bg-primary/10 px-4 text-sm font-medium text-primary"><CheckCircle2 className="mr-1.5" size={16} aria-hidden />{c.plan.inBudgetDone}</span>
                      : <button type="button" disabled={busyCost !== null || x.amount <= 0} onClick={() => void costToBudget(x)} className="min-h-11 rounded-full border border-primary px-4 text-sm font-medium text-primary hover:bg-primary hover:text-white disabled:opacity-50">{c.plan.toBudget}</button>)}
                    <button type="button" aria-label={`${c.plan.remove} ${x.label}`} onClick={() => update((p) => ({ ...p, costs: p.costs.filter((y) => y.id !== x.id) }))} className="min-h-11 rounded-full border border-border px-3"><Trash2 size={16} aria-hidden /></button>
                  </div>
                </li>
              ))}
            </ul>
            <button type="button" disabled={plan.costs.length >= 120} onClick={() => update((p) => ({ ...p, costs: [...p.costs, { id: newId("cost"), kind: "stay", label: "", amount: 0, status: "estimate", stopId: null, expenseId: null }] }))} className="mt-3 min-h-11 rounded-full border border-border px-4 text-sm font-medium"><Plus className="mr-1 inline" size={16} aria-hidden />{c.plan.addCost}</button>
          </AppCard>
        </>
      )}

      {tab === "docs" && (
        <AppCard padding="lg">
          <h2 className="text-xl font-semibold"><FileCheck2 className="mr-2 inline" size={20} aria-hidden />{c.docs.title}</h2>
          <p className="mt-1 text-sm text-muted-fg">{c.docs.intro}</p>
          {!plan.departure && <p className="mt-3 rounded-xl bg-muted p-3 text-sm">{c.docs.noDate}</p>}
          <ul className="mt-4 space-y-2">
            {docs.map((d) => (
              <li key={d.key} className={`flex items-start gap-3 rounded-xl border p-3 ${d.overdue ? "border-red-300 bg-red-50" : "border-border"}`}>
                <input id={`doc-${d.key}`} type="checkbox" className="mt-1 h-5 w-5" checked={d.done} onChange={(e) => update((p) => ({ ...p, docsDone: e.target.checked ? [...p.docsDone, d.key] : p.docsDone.filter((k: DocKey) => k !== d.key) }))} />
                <label htmlFor={`doc-${d.key}`} className={`flex-1 text-sm ${d.done ? "line-through text-muted-fg" : ""}`}>
                  {c.docItems[d.key]}
                  {d.due && <span className="block text-xs text-muted-fg">{c.docs.due} {day(d.due)}{d.overdue ? ` · ${c.docs.overdue}` : ""}</span>}
                </label>
              </li>
            ))}
            {plan.customDocs.map((d) => (
              <li key={d.id} className="flex items-start gap-3 rounded-xl border border-border p-3">
                <input type="checkbox" aria-label={c.docs.done} className="mt-3 h-5 w-5" checked={d.done} onChange={(e) => update((p) => ({ ...p, customDocs: p.customDocs.map((y) => y.id === d.id ? { ...y, done: e.target.checked } : y) }))} />
                <div className="grid flex-1 gap-2 sm:grid-cols-[2fr_1fr]">
                  <label className="text-xs font-medium">{c.docs.customLabel}<input className={`${input} mt-1`} maxLength={200} value={d.label} onChange={(e) => update((p) => ({ ...p, customDocs: p.customDocs.map((y) => y.id === d.id ? { ...y, label: e.target.value } : y) }))} /></label>
                  <label className="text-xs font-medium">{c.docs.customDue}<input className={`${input} mt-1`} type="date" value={d.due ?? ""} onChange={(e) => update((p) => ({ ...p, customDocs: p.customDocs.map((y) => y.id === d.id ? { ...y, due: e.target.value || null } : y) }))} /></label>
                </div>
                <button type="button" aria-label={c.plan.remove} onClick={() => update((p) => ({ ...p, customDocs: p.customDocs.filter((y) => y.id !== d.id) }))} className="mt-5 min-h-11 rounded-full border border-border px-3"><Trash2 size={16} aria-hidden /></button>
              </li>
            ))}
          </ul>
          <button type="button" disabled={plan.customDocs.length >= 40} onClick={() => update((p) => ({ ...p, customDocs: [...p.customDocs, { id: newId("doc"), label: c.docs.customLabel, due: null, done: false }] }))} className="mt-3 min-h-11 rounded-full border border-border px-4 text-sm font-medium"><Plus className="mr-1 inline" size={16} aria-hidden />{c.docs.addCustom}</button>
          <p className="mt-4 text-sm">{c.docs.official} <a className="underline" href={OFFICIAL_TRAVEL_INFO} target="_blank" rel="noopener noreferrer">viaggiaresicuri.it</a></p>
        </AppCard>
      )}

      {tab === "gifts" && (
        <AppCard padding="lg">
          <h2 className="text-xl font-semibold"><Gift className="mr-2 inline" size={20} aria-hidden />{c.gifts.title}</h2>
          <p className="mt-1 text-sm text-muted-fg">{c.gifts.intro}</p>
          {mode === "ready" && gifts === null && <p className="mt-3 text-sm text-red-700">{c.gifts.error}</p>}
          {gifts && gifts.length === 0 && <p className="mt-3 text-sm">{c.gifts.none}</p>}
          {gifts && gifts.length > 0 && (
            <ul className="mt-3 space-y-2">
              {gifts.map((g) => <li key={g.id} className="flex justify-between gap-3 rounded-xl bg-muted p-3 text-sm"><span>{g.name}</span><span>{c.gifts.target}: {g.targetAmount ? money(Number(g.targetAmount)) : "—"}</span></li>)}
            </ul>
          )}
          {mode === "ready" && (
            <div className="mt-4 flex flex-wrap items-end gap-3">
              <label className="text-xs font-medium">{c.gifts.target} (€)<input className={`${input} mt-1 w-40`} type="number" min="0" inputMode="decimal" value={giftTarget} placeholder={totals.remaining && totals.remaining > 0 ? String(Math.round(totals.remaining)) : ""} onChange={(e) => setGiftTarget(e.target.value)} /></label>
              <button type="button" onClick={() => void addGift()} className="min-h-11 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground">{c.gifts.add}</button>
              <Link href={`/${locale}/lista-nozze`} className="min-h-11 content-center rounded-full border border-border px-4 text-sm">{c.gifts.open}</Link>
            </div>
          )}
          <p className="mt-4 text-xs text-muted-fg">{c.gifts.noPayments}</p>
        </AppCard>
      )}
    </div>
  );
}
