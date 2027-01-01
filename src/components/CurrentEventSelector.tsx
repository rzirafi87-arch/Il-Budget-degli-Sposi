"use client";

import { usePrivateEventPreview } from "@/components/PrivateEventPreview";

import { getBrowserClient } from "@/lib/supabaseBrowser";
import { eventDestination } from "@/lib/eventDestination";
import { isCelebrationType } from "@/features/events/celebrations/model";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";

type EventSummary = {
  id: string;
  name: string | null;
  eventType: string;
  date: string | null;
  capability: { availabilityStatus: "READY" | "COMING_SOON" | "INTERNAL_ONLY" };
};

type Payload = {
  status: "RESOLVED" | "NO_EVENT" | "SELECTION_REQUIRED";
  currentEvent: (EventSummary & { eventId: string }) | null;
  events: EventSummary[];
};

export default function CurrentEventSelector() {
  const t = useTranslations("milestone9.currentEvent");
  const celebrationPreview = usePrivateEventPreview();
  const locale = useLocale();
  const feedback = useTranslations("branch54");
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const id = useId();
  const selectRef = useRef<HTMLSelectElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const [payload, setPayload] = useState<Payload | null>(null);
  const [switching, setSwitching] = useState(false);
  const [pendingEventId, setPendingEventId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      const { data } = await getBrowserClient().auth.getSession();
      const jwt = data.session?.access_token;
      if (!jwt) return;
      const response = await fetch("/api/my/current-event", {
        headers: { Authorization: `Bearer ${jwt}` },
        cache: "no-store",
      });
      if (!response.ok) throw new Error("EVENTS_LOAD_FAILED");
      const result = (await response.json()) as Payload;
      if (active) setPayload(result);
    })().catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [attempt]);

  useEffect(() => {
    if (!pendingEventId) return;
    cancelRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !switching) {
        setPendingEventId(null);
        requestAnimationFrame(() => selectRef.current?.focus());
        return;
      }
      if (event.key !== "Tab") return;
      const dialog = cancelRef.current?.closest('[role="dialog"]');
      const focusable = dialog?.querySelectorAll<HTMLElement>('button:not([disabled]), select:not([disabled]), input:not([disabled])');
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [pendingEventId, switching]);

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === "currentEventChangedAt" && event.newValue) window.location.reload();
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  if (failed) return <div role="alert">
    <p>{feedback("loadError")}</p>
    <button type="button" className="app-button app-button--outline" onClick={() => {
      setFailed(false);
      setAttempt(value => value + 1);
    }}>{feedback("retry")}</button>
  </div>;
  if (!payload) return null;
  const addEvent = <a className="app-button app-button--outline app-button--sm min-h-10 shrink-0" href={celebrationPreview ? `/${locale}/anteprima/feste` : `/${locale}/select-event-type?new=1`}>{t("add")}</a>;
  if (payload.events.length === 0) return <div className="flex flex-wrap items-center gap-2"><p className="text-sm text-muted-fg">{t("none")}</p>{addEvent}</div>;
  if (payload.events.length === 1 && payload.status === "RESOLVED") {
    const only = payload.events[0];
    return <div className="flex flex-wrap items-center gap-2"><p className="min-w-0 flex-1 text-sm font-semibold text-fg">{only.name || only.eventType}{only.date ? ` · ${only.date.slice(0, 10)}` : ""}</p>{addEvent}</div>;
  }

  const value = payload.currentEvent?.eventId || "";
  const pendingEvent = payload.events.find((item) => item.id === pendingEventId);

  async function confirmSwitch() {
    if (!pendingEventId || pendingEventId === value) return;
    setSwitching(true);
    try {
      const { data } = await getBrowserClient().auth.getSession();
      const jwt = data.session?.access_token;
      if (!jwt) throw new Error("NOT_AUTHENTICATED");
      const response = await fetch("/api/my/current-event", {
        method: "POST",
        headers: { Authorization: `Bearer ${jwt}`, "Content-Type": "application/json" },
        body: JSON.stringify({ eventId: pendingEventId }),
      });
      if (!response.ok) throw new Error("EVENT_SELECTION_FAILED");
      const next = (await response.json()) as Payload;
      if (!next.currentEvent || next.currentEvent.eventId !== pendingEventId) throw new Error("EVENT_SELECTION_FAILED");
      const eventType = next.currentEvent?.eventType;
      try {
        if (eventType) {
          localStorage.setItem("eventType", eventType);
          // The header reads the cookie too: keep both on the chosen event.
          document.cookie = `eventType=${eventType}; Path=/; Max-Age=15552000; SameSite=Lax`;
        }
        localStorage.setItem("currentEventChangedAt", String(Date.now()));
      } catch { /* The authoritative server selection already committed. */ }
      window.location.assign(eventDestination(locale, next.currentEvent, { celebrationPreview }));
    } catch {
      setFailed(true);
    } finally {
      setSwitching(false);
      setPendingEventId(null);
    }
  }
  return (
    <div className="min-w-0">
      <label className="block text-sm" htmlFor={id}>{t("change")}</label>
      <div className="mt-1 flex flex-wrap items-center gap-2">
      <select
        ref={selectRef}
        id={id}
        aria-label={`${t("label")}. ${t("change")}`}
        className="min-h-10 min-w-[12rem] flex-1 rounded-xl border border-border bg-card px-3 text-sm font-semibold text-fg shadow-soft-sm focus-ring-sage disabled:cursor-wait disabled:opacity-60"
        value={value}
        disabled={switching}
        onChange={(event) => {
          const eventId = event.target.value;
          if (!eventId || eventId === value) return;
          setPendingEventId(eventId);
        }}
      >
        <option value="" disabled>{t("choose")}</option>
        {payload.events.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name || item.eventType}{item.date ? ` · ${item.date.slice(0, 10)}` : ""}{item.capability.availabilityStatus === "COMING_SOON" && !(celebrationPreview && (isCelebrationType(item.eventType) || item.eventType === "baptism")) ? ` · ${t("soon")}` : ""}
          </option>
        ))}
      </select>
      {addEvent}
      </div>
      {pendingEvent && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-black/45 p-4" role="presentation">
          <section className="w-full max-w-md rounded-2xl border border-border bg-bg p-5 text-fg shadow-2xl" role="dialog" aria-modal="true" aria-labelledby={`${id}-switch-title`}>
            <h2 id={`${id}-switch-title`} className="text-lg font-semibold">{t("confirmTitle")}</h2>
            <p className="mt-2 text-sm text-muted-fg">{t("confirmDescription", { event: pendingEvent.name || pendingEvent.eventType })}</p>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button ref={cancelRef} type="button" className="app-button app-button--ghost" disabled={switching} onClick={() => { setPendingEventId(null); requestAnimationFrame(() => selectRef.current?.focus()); }}>{t("cancel")}</button>
              <button type="button" className="app-button app-button--primary" disabled={switching} onClick={confirmSwitch}>{switching ? t("switching") : t("confirm")}</button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
