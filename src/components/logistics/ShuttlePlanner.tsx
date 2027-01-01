"use client";

import { AppCard } from "@/components/ui/AppCard";
import { getUserCountrySafe } from "@/constants/geo";
import { fill, shuttleText } from "@/features/logistics/copy";
import {
  BUDGET_CATEGORY, BUDGET_SUBCATEGORY, LIMITS, defaultSeats, emptyShuttlePlan, guestTrips, legs, newId, orderedStops, runSummary, runText,
  shuttleTotals, suggestedRuns, vehicles, withoutMissingGuests,
  type ShuttleLeg, type ShuttlePlan, type ShuttleRun, type ShuttleStop, type ShuttleVehicle,
} from "@/features/logistics/shuttles";
import { currencyForCountry } from "@/lib/currency";
import { getBrowserClient } from "@/lib/supabaseBrowser";
import { AlertTriangle, Bus, CheckCircle2, Clipboard, Clock, MapPin, Plus, Search, Trash2, Undo2, Users } from "lucide-react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type SaveState = "idle" | "saving" | "saved" | "error";
type Mode = "loading" | "ready" | "local";
type Guest = { id: string; name: string; attending: boolean; rsvpReceived: boolean };

const input = "min-h-11 w-full rounded-xl border border-border bg-bg px-3";
const chip = "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs";

function today() {
  return new Date().toISOString().slice(0, 10);
}

export default function ShuttlePlanner() {
  const locale = useLocale();
  const c = shuttleText(locale);
  // Read once in the browser: amounts are shown only after the plan has loaded.
  const [currency] = useState(() => (typeof document === "undefined" ? "EUR" : currencyForCountry(getUserCountrySafe())));
  const money = useCallback((value: number) => new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 0, useGrouping: "always" }).format(value), [currency, locale]);

  const [mode, setMode] = useState<Mode>("loading");
  const [plan, setPlan] = useState<ShuttlePlan>(emptyShuttlePlan);
  const [guests, setGuests] = useState<Guest[] | null>(null);
  const [places, setPlaces] = useState({ ceremony: "", reception: "" });
  const [meeting, setMeeting] = useState("");
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [notice, setNotice] = useState<string | null>(null);
  const [busyRun, setBusyRun] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [onlyAttending, setOnlyAttending] = useState(false);
  const dirty = useRef(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const token = useCallback(async () => {
    const { data } = await getBrowserClient().auth.getSession();
    return data.session?.access_token ?? null;
  }, []);

  const load = useCallback(async () => {
    try {
      const jwt = await token();
      if (!jwt) { setMode("local"); return; }
      const headers = { Authorization: `Bearer ${jwt}` };
      const [res, gl, sel] = await Promise.all([
        fetch("/api/my/logistics/shuttles", { headers, cache: "no-store" }),
        fetch("/api/my/guests", { headers, cache: "no-store" }).catch(() => null),
        fetch("/api/my/planning-selections", { headers, cache: "no-store" }).catch(() => null),
      ]);
      if (!res.ok) { setMode("local"); return; }
      const json = await res.json();
      let list: Guest[] | null = null;
      if (gl?.ok) {
        const g = await gl.json();
        list = ((g.guests || []) as Guest[]).map((x) => ({ id: String(x.id), name: String(x.name || ""), attending: Boolean(x.attending), rsvpReceived: Boolean(x.rsvpReceived) }));
      }
      setGuests(list);
      if (sel?.ok) {
        const s = await sel.json();
        const locs = (s.locations || []) as { location_role?: string; locations?: { name?: string } | null }[];
        const nameOf = (role: string) => locs.find((l) => l.location_role === role)?.locations?.name || "";
        setPlaces({ ceremony: s.church?.churches?.name || nameOf("ceremony"), reception: nameOf("reception") || nameOf("party") });
      }
      const stored: ShuttlePlan = json.plan ?? emptyShuttlePlan();
      setPlan(list ? withoutMissingGuests(stored, list.map((g) => g.id)) : stored);
      setMode("ready");
    } catch {
      setMode("local");
    }
  }, [token]);

  useEffect(() => { void load(); }, [load]);

  const save = useCallback(async (next: ShuttlePlan) => {
    if (mode !== "ready") return;
    setSaveState("saving");
    try {
      const jwt = await token();
      const res = await fetch("/api/my/logistics/shuttles", {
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

  const update = (change: (p: ShuttlePlan) => ShuttlePlan) => {
    dirty.current = true;
    setPlan((p) => change(p));
  };
  const setRun = (id: string, patch: Partial<ShuttleRun>) => update((p) => ({ ...p, runs: p.runs.map((r) => r.id === id ? { ...r, ...patch } : r) }));
  const setStop = (runId: string, stopId: string, patch: Partial<ShuttleStop>) =>
    update((p) => ({ ...p, runs: p.runs.map((r) => r.id === runId ? { ...r, stops: r.stops.map((s) => s.id === stopId ? { ...s, ...patch } : s) } : r) }));
  const removeStop = (runId: string, stopId: string) => update((p) => ({
    ...p,
    runs: p.runs.map((r) => r.id === runId ? { ...r, stops: r.stops.filter((s) => s.id !== stopId) } : r),
    riders: p.riders.map((x) => x.runId === runId && x.stopId === stopId ? { ...x, stopId: null } : x),
  }));
  const removeRun = (runId: string) => update((p) => ({ ...p, runs: p.runs.filter((r) => r.id !== runId), riders: p.riders.filter((x) => x.runId !== runId) }));
  const addRun = (leg: ShuttleLeg = "outbound") => update((p) => ({
    ...p,
    runs: [...p.runs, { id: newId("run"), label: c.defaultLabels[leg], leg, vehicle: "bus", seats: defaultSeats.bus, company: "", contact: "", cost: null, expenseId: null, stops: [{ id: newId("stop"), place: "", time: "", note: "" }] }],
  }));
  const suggest = () => update((p) => ({ ...p, runs: [...p.runs, ...suggestedRuns({ ...places, labels: c.defaultLabels, meeting: meeting.trim() || c.start.meeting })] }));

  /** Choice of a guest on a run: "" = not on it, "-" = on it without a stop yet, else the stop id. */
  function setRider(guestId: string, runId: string, value: string) {
    update((p) => {
      const rest = p.riders.filter((x) => !(x.guestId === guestId && x.runId === runId));
      if (value === "") return { ...p, riders: rest };
      return { ...p, riders: [...rest, { guestId, runId, stopId: value === "-" ? null : value }] };
    });
  }

  /** Puts on a return run every guest who came by shuttle and has no ride back, at the stop with the same name when there is one. */
  function bringBack(run: ShuttleRun) {
    const trips = guestTrips(plan);
    const missing = [...trips.values()].filter((t) => t.outbound && !t.return).map((t) => t.guestId);
    const stopByPlace = new Map(run.stops.map((s) => [s.place.trim().toLocaleLowerCase(), s.id]));
    const outboundStop = (guestId: string) => {
      const r = plan.riders.find((x) => x.guestId === guestId && plan.runs.find((y) => y.id === x.runId)?.leg === "outbound");
      const stop = r?.stopId ? plan.runs.find((y) => y.id === r.runId)?.stops.find((s) => s.id === r.stopId) : null;
      return stop ? stopByPlace.get(stop.place.trim().toLocaleLowerCase()) ?? null : null;
    };
    update((p) => ({ ...p, riders: [...p.riders, ...missing.map((guestId) => ({ guestId, runId: run.id, stopId: outboundStop(guestId) }))].slice(0, LIMITS.riders) }));
    setNotice(fill(c.run.broughtBack, { n: missing.length }));
  }

  async function runToBudget(run: ShuttleRun) {
    if (run.expenseId || busyRun || !run.cost) return;
    setBusyRun(run.id);
    setNotice(null);
    try {
      const jwt = await token();
      const res = await fetch("/api/my/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(jwt ? { Authorization: `Bearer ${jwt}` } : {}) },
        body: JSON.stringify({
          category: BUDGET_CATEGORY, subcategory: BUDGET_SUBCATEGORY, supplier: run.company,
          description: run.label || c.defaultLabels[run.leg], amount: run.cost, spendType: "common",
          status: "pending", date: today(), notes: c.eyebrow, fromDashboard: false,
        }),
      });
      const json = await res.json().catch(() => ({}));
      const expenseId = json?.expense?.id;
      if (!res.ok || typeof expenseId !== "string") throw new Error("EXPENSE_CREATE_FAILED");
      setRun(run.id, { expenseId });
    } catch {
      setNotice(c.run.toBudgetError);
    } finally {
      setBusyRun(null);
    }
  }

  const names = useMemo(() => new Map((guests ?? []).map((g) => [g.id, g.name])), [guests]);
  async function copy(run: ShuttleRun, withNames: boolean) {
    const n = plan.riders.filter((r) => r.runId === run.id).length;
    const textOut = runText(plan, run, names, { withNames, noTime: c.run.noTime, noStop: c.run.noStop, seatsLine: fill(c.run.seatsLine, { n, seats: run.seats }) });
    try {
      await navigator.clipboard.writeText(textOut);
      setNotice(c.run.copied);
    } catch {
      setNotice(`${c.run.copyFailed}\n\n${textOut}`);
    }
  }

  const totals = shuttleTotals(plan);
  const trips = useMemo(() => guestTrips(plan), [plan]);
  const visibleGuests = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return (guests ?? []).filter((g) => (!onlyAttending || g.attending) && (!q || g.name.toLocaleLowerCase().includes(q)));
  }, [guests, onlyAttending, query]);

  if (mode === "loading") return <p role="status" aria-live="polite" className="p-6 text-muted-fg">{c.loading}</p>;

  const warnings = [
    totals.overbooked > 0 ? fill(c.summary.overbooked, { n: totals.overbooked }) : null,
    totals.missingReturn > 0 ? fill(c.summary.missingReturn, { n: totals.missingReturn }) : null,
    totals.missingOutbound > 0 ? fill(c.summary.missingOutbound, { n: totals.missingOutbound }) : null,
  ].filter((x): x is string => Boolean(x));

  return (
    <div className="space-y-5">
      <AppCard padding="lg">
        <div className="flex items-start gap-3">
          <span className="app-page-header__icon"><Bus size={22} aria-hidden /></span>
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
        {mode === "local" && (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-muted p-3 text-sm">
            <span className="flex-1">{c.loginNeeded}</span>
            <button type="button" onClick={() => { setMode("loading"); void load(); }} className="min-h-11 rounded-full border border-border bg-white px-4 font-medium">{c.retry}</button>
          </div>
        )}
        {mode === "ready" && (
          <>
            <dl className="mt-6 grid grid-cols-2 gap-3 text-sm lg:grid-cols-4" data-testid="shuttle-summary">
              <div className="rounded-2xl border border-border bg-bg p-4"><dt className="text-xs font-medium uppercase tracking-wide text-muted-fg">{c.summary.runs}</dt><dd className="mt-1 text-xl font-semibold tabular-nums">{totals.runs}</dd><dd className="mt-1 text-xs text-muted-fg">{c.summary.seats}: {totals.seats}</dd></div>
              <div className="rounded-2xl border border-border bg-bg p-4"><dt className="text-xs font-medium uppercase tracking-wide text-muted-fg">{c.summary.guests}</dt><dd className="mt-1 text-xl font-semibold tabular-nums">{totals.guests}{guests ? <span className="text-sm font-normal text-muted-fg"> / {guests.length}</span> : null}</dd></div>
              <div className="rounded-2xl border border-border bg-bg p-4"><dt className="text-xs font-medium uppercase tracking-wide text-muted-fg">{c.summary.cost}</dt><dd className="mt-1 text-xl font-semibold tabular-nums">{money(totals.cost)}</dd></div>
              <div className="rounded-2xl border border-border bg-bg p-4"><dt className="text-xs font-medium uppercase tracking-wide text-muted-fg">{c.summary.inBudget}</dt><dd className="mt-1 text-xl font-semibold tabular-nums">{money(totals.inBudget)}</dd><dd className="mt-1 text-xs"><Link className="underline underline-offset-2" href={`/${locale}/budget`}>{c.summary.openBudget}</Link></dd></div>
            </dl>
            {plan.runs.length > 0 && (
              warnings.length > 0
                ? <ul className="mt-4 space-y-1.5" data-testid="shuttle-warnings">{warnings.map((w) => <li key={w} className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"><AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden />{w}</li>)}</ul>
                : totals.guests > 0 && <p className="mt-4 flex items-center gap-2 text-sm font-medium text-primary"><CheckCircle2 size={16} aria-hidden />{c.summary.allGood}</p>
            )}
          </>
        )}
      </AppCard>

      {notice && <p role="status" className="whitespace-pre-wrap rounded-xl bg-muted p-3 text-sm">{notice}</p>}

      {mode === "ready" && plan.runs.length === 0 && (
        <AppCard padding="lg">
          <h2 className="text-xl font-semibold">{c.start.title}</h2>
          <p className="mt-1 text-sm text-muted-fg">{c.start.intro}</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <label className="text-xs font-medium">{c.start.meeting}<input className={`${input} mt-1`} maxLength={LIMITS.text} value={meeting} placeholder={c.start.meeting} onChange={(e) => setMeeting(e.target.value)} /></label>
            <label className="text-xs font-medium">{c.legs.outbound}<input className={`${input} mt-1`} maxLength={LIMITS.text} value={places.ceremony} onChange={(e) => setPlaces((x) => ({ ...x, ceremony: e.target.value }))} /></label>
            <label className="text-xs font-medium">{c.legs.return}<input className={`${input} mt-1`} maxLength={LIMITS.text} value={places.reception} onChange={(e) => setPlaces((x) => ({ ...x, reception: e.target.value }))} /></label>
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" onClick={suggest} className="min-h-11 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">{c.start.suggest}</button>
            <button type="button" onClick={() => addRun()} className="min-h-11 rounded-full border border-border px-5 text-sm font-medium">{c.start.blank}</button>
          </div>
        </AppCard>
      )}

      {mode === "ready" && plan.runs.map((run) => {
        const s = runSummary(plan, run);
        return (
          <AppCard key={run.id} padding="lg" data-testid="shuttle-run">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="min-w-0 flex-1 basis-full text-xl font-semibold sm:basis-auto"><Bus className="mr-2 inline" size={20} aria-hidden />{run.label || c.defaultLabels[run.leg]}</h2>
              <span className={`${chip} ${s.over > 0 ? "border-red-300 bg-red-50 text-red-900" : "border-border"}`}><Users size={12} aria-hidden />{fill(c.run.riders, { n: s.riders, seats: run.seats })}</span>
              <span className={`${chip} ${s.over > 0 ? "border-red-300 bg-red-50 text-red-900" : "border-border text-muted-fg"}`}>{s.over > 0 ? fill(c.run.over, { n: s.over }) : fill(c.run.free, { n: s.free })}</span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-12">
              <label className="text-xs font-medium sm:col-span-5">{c.run.label}<input className={`${input} mt-1`} maxLength={LIMITS.text} value={run.label} onChange={(e) => setRun(run.id, { label: e.target.value })} /></label>
              <label className="text-xs font-medium sm:col-span-4">{c.run.leg}<select className={`${input} mt-1`} value={run.leg} onChange={(e) => setRun(run.id, { leg: e.target.value as ShuttleLeg })}>{legs.map((l) => <option key={l} value={l}>{c.legs[l]}</option>)}</select></label>
              <label className="text-xs font-medium sm:col-span-3">{c.run.vehicle}<select className={`${input} mt-1`} value={run.vehicle} onChange={(e) => { const v = e.target.value as ShuttleVehicle; setRun(run.id, { vehicle: v, seats: defaultSeats[v] }); }}>{vehicles.map((v) => <option key={v} value={v}>{c.vehicles[v]}</option>)}</select></label>
              <label className="text-xs font-medium sm:col-span-2">{c.run.seats}<input className={`${input} mt-1 tabular-nums`} type="number" min="1" max={LIMITS.seats} value={run.seats} onChange={(e) => setRun(run.id, { seats: Math.max(1, Math.min(LIMITS.seats, Math.round(Number(e.target.value) || 1))) })} /></label>
              <label className="text-xs font-medium sm:col-span-4">{c.run.company}<input className={`${input} mt-1`} maxLength={LIMITS.text} value={run.company} onChange={(e) => setRun(run.id, { company: e.target.value })} /></label>
              <label className="text-xs font-medium sm:col-span-3">{c.run.contact}<input className={`${input} mt-1`} type="tel" maxLength={LIMITS.text} value={run.contact} onChange={(e) => setRun(run.id, { contact: e.target.value })} /></label>
              <label className="text-xs font-medium sm:col-span-3">{c.run.cost} ({currency})<input className={`${input} mt-1 tabular-nums`} type="number" min="0" inputMode="decimal" value={run.cost ?? ""} onChange={(e) => setRun(run.id, { cost: e.target.value === "" ? null : Math.max(0, Math.min(1_000_000, Number(e.target.value) || 0)) })} /></label>
            </div>

            <h3 className="mt-5 text-sm font-semibold"><MapPin className="mr-1 inline" size={16} aria-hidden />{c.run.stops}</h3>
            <ol className="mt-2 space-y-2">
              {orderedStops(run).map((stop) => (
                <li key={stop.id} className="grid grid-cols-[10rem_1fr_auto] items-end gap-2 rounded-xl border border-border bg-bg p-3 sm:grid-cols-[8.5rem_2fr_2fr_auto]">
                  <label className="text-xs font-medium">{c.run.time}<span className="relative mt-1 flex"><Clock className="pointer-events-none absolute left-2.5 top-3 text-muted-fg" size={16} aria-hidden /><input className={`${input} pl-8`} type="time" value={stop.time} onChange={(e) => setStop(run.id, stop.id, { time: e.target.value })} /></span></label>
                  <label className="order-3 col-span-3 text-xs font-medium sm:order-none sm:col-span-1">{c.run.place} <span className="font-normal text-muted-fg">({s.byStop[stop.id] ?? 0})</span><input className={`${input} mt-1`} maxLength={LIMITS.text} value={stop.place} onChange={(e) => setStop(run.id, stop.id, { place: e.target.value })} /></label>
                  <label className="order-4 col-span-3 text-xs font-medium sm:order-none sm:col-span-1">{c.run.note}<input className={`${input} mt-1`} maxLength={LIMITS.note} value={stop.note} onChange={(e) => setStop(run.id, stop.id, { note: e.target.value })} /></label>
                  <button type="button" aria-label={`${c.run.remove} ${stop.place}`} onClick={() => removeStop(run.id, stop.id)} className="col-start-3 row-start-1 min-h-11 justify-self-end rounded-full border border-border px-3 sm:col-start-auto sm:row-start-auto"><Trash2 size={16} aria-hidden /></button>
                </li>
              ))}
            </ol>
            {s.noStop > 0 && <p className="mt-2 text-xs text-muted-fg">{c.run.noStop}: {s.noStop}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button type="button" disabled={run.stops.length >= LIMITS.stops} onClick={() => setRun(run.id, { stops: [...run.stops, { id: newId("stop"), place: "", time: "", note: "" }] })} className="min-h-11 rounded-full border border-border px-4 text-sm font-medium"><Plus className="mr-1 inline" size={16} aria-hidden />{c.run.addStop}</button>
              {run.leg === "return" && totals.missingReturn > 0 && <button type="button" onClick={() => bringBack(run)} className="min-h-11 rounded-full border border-primary px-4 text-sm font-medium text-primary hover:bg-primary hover:text-white"><Undo2 className="mr-1 inline" size={16} aria-hidden />{c.run.bringBack}</button>}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
              <button type="button" onClick={() => void copy(run, true)} className="min-h-11 rounded-full border border-border px-4 text-sm font-medium"><Clipboard className="mr-1 inline" size={16} aria-hidden />{c.run.copyDriver}</button>
              <button type="button" onClick={() => void copy(run, false)} className="min-h-11 rounded-full border border-border px-4 text-sm font-medium"><Clipboard className="mr-1 inline" size={16} aria-hidden />{c.run.copyGuests}</button>
              <span className="flex-1" />
              {run.expenseId
                ? <span className="inline-flex min-h-11 items-center rounded-full bg-primary/10 px-4 text-sm font-medium text-primary"><CheckCircle2 className="mr-1.5" size={16} aria-hidden />{c.run.inBudget}</span>
                : <button type="button" disabled={busyRun !== null || !run.cost} onClick={() => void runToBudget(run)} className="min-h-11 rounded-full border border-primary px-4 text-sm font-medium text-primary hover:bg-primary hover:text-white disabled:opacity-50">{c.run.toBudget}</button>}
              <button type="button" aria-label={`${c.run.removeRun} ${run.label}`} onClick={() => removeRun(run.id)} className="min-h-11 rounded-full border border-border px-3"><Trash2 size={16} aria-hidden /></button>
            </div>
          </AppCard>
        );
      })}

      {mode === "ready" && plan.runs.length > 0 && (
        <button type="button" disabled={plan.runs.length >= LIMITS.runs} onClick={() => addRun(plan.runs.some((r) => r.leg === "return") ? "outbound" : "return")} className="min-h-11 rounded-full border border-border bg-white px-5 text-sm font-medium"><Plus className="mr-1 inline" size={16} aria-hidden />{c.addRun}</button>
      )}

      {mode === "ready" && (
        <AppCard padding="lg">
          <h2 className="text-xl font-semibold"><Users className="mr-2 inline" size={20} aria-hidden />{c.guests.title}</h2>
          <p className="mt-1 text-sm text-muted-fg">{c.guests.intro}</p>
          {guests === null && <p className="mt-3 text-sm text-red-700">{c.guests.error}</p>}
          {plan.runs.length === 0 && <p className="mt-3 text-sm">{c.guests.noRuns}</p>}
          {guests && plan.runs.length > 0 && (
            <>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <label className="relative flex min-w-[14rem] flex-1"><span className="sr-only">{c.guests.search}</span><Search className="pointer-events-none absolute left-3 top-3 text-muted-fg" size={18} aria-hidden /><input className={`${input} pl-10`} type="search" value={query} placeholder={c.guests.search} onChange={(e) => setQuery(e.target.value)} /></label>
                <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={onlyAttending} onChange={(e) => setOnlyAttending(e.target.checked)} />{c.guests.onlyAttending}</label>
              </div>
              {visibleGuests.length === 0
                ? <p className="mt-4 text-sm">{c.guests.none} <Link className="underline" href={`/${locale}/invitati`}>{c.guests.open}</Link></p>
                : (
                  <ul className="mt-4 divide-y divide-border rounded-2xl border border-border" data-testid="shuttle-guests">
                    {visibleGuests.map((g) => {
                      const trip = trips.get(g.id);
                      const hasReturnRuns = plan.runs.some((r) => r.leg === "return");
                      const hasOutboundRuns = plan.runs.some((r) => r.leg !== "return");
                      return (
                        <li key={g.id} className="grid gap-2 p-3 sm:grid-cols-[minmax(10rem,1fr)_3fr] sm:items-center">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{g.name}</p>
                            {trip?.outbound && !trip.return && hasReturnRuns && <span className={`${chip} mt-1 border-amber-300 bg-amber-50 text-amber-900`}>{c.guests.missingReturn}</span>}
                            {trip?.return && !trip.outbound && hasOutboundRuns && <span className={`${chip} mt-1 border-amber-300 bg-amber-50 text-amber-900`}>{c.guests.missingOutbound}</span>}
                          </div>
                          <div className="grid gap-2 sm:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]">
                            {plan.runs.map((run) => {
                              const rider = plan.riders.find((x) => x.guestId === g.id && x.runId === run.id);
                              const value = rider ? rider.stopId ?? "-" : "";
                              return (
                                <label key={run.id} className="text-xs font-medium">
                                  <span className="block truncate text-muted-fg">{run.label || c.defaultLabels[run.leg]}</span>
                                  <select className={`${input} mt-1 ${value ? "border-primary/60" : ""}`} value={value} onChange={(e) => setRider(g.id, run.id, e.target.value)}>
                                    <option value="">{c.guests.notOnRun}</option>
                                    <option value="-">{c.guests.noStop}</option>
                                    {orderedStops(run).map((stop) => <option key={stop.id} value={stop.id}>{stop.time ? `${stop.time} · ` : ""}{stop.place || "…"}</option>)}
                                  </select>
                                </label>
                              );
                            })}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
            </>
          )}
        </AppCard>
      )}

      <p className="text-xs text-muted-fg">{c.ncc}</p>
    </div>
  );
}
