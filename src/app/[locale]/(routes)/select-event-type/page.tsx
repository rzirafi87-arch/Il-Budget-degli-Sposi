"use client";

import { LoadingState } from "@/components/ui/LoadingState";
import WeddingTraditionInfo, { WeddingTradition } from "@/components/WeddingTraditionInfo";
import { EVENT_CONFIGS } from "@/constants/eventConfigs";
import {
  getEventTypeCapability,
  publicEventTypeCapabilities,
} from "@/lib/eventTypeCapabilities";
import { getBrowserClient } from "@/lib/supabaseBrowser";
import { getOnboardingStatus } from "@/lib/onboardingClient";
import { usePrivateEventPreview } from "@/components/PrivateEventPreview";
import { isCelebrationType } from "@/features/events/celebrations/model";
import { privateCreationDestination } from "@/lib/eventDestination";

import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import React, { useEffect, useMemo, useState } from "react";

const STATUS_COPY = {
  it: {
    ready: "Disponibile",
    comingSoon: "Coming Soon",
    description: "Non ancora disponibile",
    selected: "Selezionato",
    start: "Inizia",
    creating: "Creazione del tuo evento…",
    genericError: "Impossibile completare la configurazione",
    progress: "Passaggio 3 di 3",
  },
  en: {
    ready: "Available",
    comingSoon: "Coming Soon",
    description: "Not available yet",
    selected: "Selected",
    start: "Start",
    creating: "Creating your event…",
    genericError: "Unable to complete the setup",
    progress: "Step 3 of 3",
  },
  es: {
    ready: "Disponible",
    comingSoon: "Coming Soon",
    description: "Aún no disponible",
    selected: "Seleccionado",
    start: "Empezar",
    creating: "Creando tu evento…",
    genericError: "No se puede completar la configuración",
    progress: "Paso 3 de 3",
  },
  fr: {
    ready: "Disponible", comingSoon: "Bientôt disponible", description: "Pas encore disponible",
    selected: "Sélectionné", start: "Commencer", creating: "Création de votre événement…",
    genericError: "Impossible de terminer la configuration", progress: "Étape 3 sur 3",
  },
  de: {
    ready: "Verfügbar", comingSoon: "Demnächst", description: "Noch nicht verfügbar",
    selected: "Ausgewählt", start: "Starten", creating: "Deine Veranstaltung wird erstellt…",
    genericError: "Die Einrichtung konnte nicht abgeschlossen werden", progress: "Schritt 3 von 3",
  },
} as const;

export default function SelectEventTypePage() {
  const privatePreview = usePrivateEventPreview();
  const t = useTranslations();
  const journeyT = useTranslations("branch54");
  const router = useRouter();
  const createAdditional = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("new") === "1";
  const locale = useLocale();
  const language = (["it", "en", "es", "fr", "de"] as const).find((item) => item === locale) || "it";
  const statusCopy = STATUS_COPY[language];
  const [tradition, setTradition] = useState<WeddingTradition | null>(null);
  const [partyDetails, setPartyDetails] = useState({ name: "", date: "", budget: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const searchCopy = {
    it: { search: "Cerca un evento", empty: "Nessun evento trovato", back: "Cambia tipo di evento" },
    en: { search: "Search for an event", empty: "No events found", back: "Change event type" },
    fr: { search: "Rechercher un événement", empty: "Aucun événement trouvé", back: "Changer de type d’événement" },
    es: { search: "Buscar un evento", empty: "No se encontraron eventos", back: "Cambiar tipo de evento" },
    de: { search: "Veranstaltung suchen", empty: "Keine Veranstaltungen gefunden", back: "Veranstaltungsart ändern" },
  }[language];
  const normalizeSearch = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase(locale).trim();
  const [selected, setSelected] = useState<string>("");
  useEffect(() => {
    if (!privatePreview) return;
    const requested = new URLSearchParams(window.location.search).get('event');
    if ((requested === 'wedding' || requested === 'eighteenth') && getEventTypeCapability(requested).availabilityStatus === 'READY') setSelected(requested);
  }, [privatePreview]);
  const [accessChecked, setAccessChecked] = useState(false);
  const [accessError, setAccessError] = useState<string | null>(null);
  const [accessAttempt, setAccessAttempt] = useState(0);

  const country =
    typeof window !== "undefined"
      ? localStorage.getItem("country") ||
        document.cookie.match(/(?:^|; )country=([^;]+)/)?.[1] ||
        "it"
      : "it";

  useEffect(() => {
    let active = true;
    void getOnboardingStatus()
      .then((status) => {
        if (!active) return;
        if (status.kind === "anonymous") {
          router.replace(`/${locale}/auth`);
          return;
        }
        if (status.kind === "complete" && !createAdditional) {
          router.replace(`/${locale}/dashboard`);
          return;
        }
        if (status.kind === "needs-event-selection" && !createAdditional) {
          router.replace(`/${locale}/select-event`);
          return;
        }
        setAccessChecked(true);
      })
      .catch(() => { if (active) setAccessError("READ_FAILED"); });
    return () => {
      active = false;
    };
  }, [createAdditional, locale, router, accessAttempt]);

  useEffect(() => {
    if (!country) return;
    fetch(`/api/traditions?country=${encodeURIComponent(country)}`)
      .then((r) => r.json())
      .then((d) => setTradition((d.traditions && d.traditions[0]) || null))
      .catch(() => setTradition(null));
  }, [country]);

  useEffect(() => {
    try {
      const cookieLang = document.cookie.match(/(?:^|; )language=([^;]+)/)?.[1];
      const cookieCountry = document.cookie.match(/(?:^|; )country=([^;]+)/)?.[1];
      const lsLang = localStorage.getItem("language");
      const lsCountry = localStorage.getItem("country");
      if (!(cookieLang || lsLang)) {
        router.replace(`/${locale}/select-language`);
        return;
      }
      if (!(cookieCountry || lsCountry)) {
        router.replace(`/${locale}/select-country`);
        return;
      }
      if (lsLang && !cookieLang) {
        document.cookie = `language=${lsLang}; Path=/; Max-Age=15552000; SameSite=Lax`;
      }
      if (lsCountry && !cookieCountry) {
        document.cookie = `country=${lsCountry}; Path=/; Max-Age=15552000; SameSite=Lax`;
      }
    } catch {
      // Client-only onboarding state; nothing to do during SSR.
    }
  }, [router, locale]);

  const events = useMemo(() => {
    const configs = EVENT_CONFIGS as Record<string, { name: string; emoji: string }>;
    return publicEventTypeCapabilities().map((capability) => ({
      slug: capability.slug,
      label: t(`events.${capability.slug}`),
      emoji: configs[capability.slug]?.emoji || "✨",
      capability,
    }));
  }, [t]);

  // Published celebrations and the baptism have their own planners: open them
  // instead of the wedding-style setup, which still accepts only READY types.
  const plannerRoute = (slug: string) => !privatePreview ? null
    : isCelebrationType(slug) ? `/${locale}/anteprima/feste?type=${slug}`
    : slug === "baptism" ? privateCreationDestination(locale, slug) : null;

  const visibleEvents = events.filter(event => normalizeSearch(`${event.label} ${event.slug}`).includes(normalizeSearch(query)));

  async function handleSelect(code: string) {
    const capability = getEventTypeCapability(code);
    if (saving || capability.availabilityStatus !== "READY") return;

    setSaving(true);
    setError(null);
    try {
      setSelected(code);

      const { data, error: sessionError } = await getBrowserClient().auth.getSession();
      const accessToken = data.session?.access_token;
      if (sessionError || !accessToken) {
        router.replace(`/${locale}/auth`);
        return;
      }

      const response = await fetch("/api/event/ensure-default", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ eventType: code, country, language: locale, createAdditional, ...(code === "eighteenth" ? { ...partyDetails, budget: Number(partyDetails.budget) } : {}) }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.ok) {
        throw new Error(payload.error || statusCopy.genericError);
      }

      localStorage.setItem("eventType", code);
      document.cookie = `eventType=${code}; Path=/; Max-Age=15552000; SameSite=Lax`;
      window.dispatchEvent(new CustomEvent("event-type-changed", { detail: code }));

      router.replace(`/${locale}/dashboard`);
    } catch {
      setError(journeyT("loadError"));
      setSaving(false);
    }
  }

  if (accessError) return <main className="mx-auto max-w-lg space-y-4 p-4"><p role="alert">{journeyT("loadError")}</p><button className="app-button app-button--primary app-button--md" onClick={() => { setAccessError(null); setAccessAttempt(value => value + 1); }}>{journeyT("retry")}</button></main>;
  if (!accessChecked) return <LoadingState label={t("milestone9.setup.checkingConfiguration")} cards={2} />;

  return (
    <main
      className="min-h-screen flex items-center justify-center"
      style={{
        background:
          "radial-gradient(1100px 500px at 0% 0%, rgba(163,181,157,0.25), transparent)," +
          "radial-gradient(900px 600px at 100% 100%, rgba(230,242,224,0.5), transparent)," +
          "linear-gradient(180deg, #f7faf7, #eef5ee)",
        backgroundImage: "url(/backgrounds/select-event-type.svg)",
        backgroundRepeat: "no-repeat",
        backgroundSize: "cover",
      }}
    >
      <div className="onboarding-panel max-w-3xl">
        <div className="onboarding-progress" aria-label={statusCopy.progress}>
          <span className="onboarding-progress__step" />
          <span className="onboarding-progress__step" />
          <span className="onboarding-progress__step onboarding-progress__step--active" />
        </div>
        <h1 className="text-3xl font-serif font-bold text-center mb-6">
          <span aria-hidden="true" className="mr-2">🎉</span>
          {t("onboarding.selectEventTypeTitle")}
        </h1>

        {selected === "wedding" && tradition && <div className="mb-6"><WeddingTraditionInfo tradition={tradition} /></div>}

        {selected !== "eighteenth" && <label className="mb-4 grid gap-2">
          <span>{searchCopy.search}</span>
          <input type="search" value={query} disabled={saving} onChange={event => setQuery(event.target.value)} className="w-full rounded-xl border border-gray-300 bg-white p-3" />
        </label>}
        {selected !== "eighteenth" && visibleEvents.length === 0 && <p role="status" className="mb-4">{searchCopy.empty}</p>}
        {selected === "eighteenth" ? (
          <form className="grid gap-4" onSubmit={e => { e.preventDefault(); void handleSelect(selected); }}>
            <button type="button" disabled={saving} className="app-button app-button--secondary" onClick={() => { setSelected(""); setError(null); }}>{searchCopy.back}</button>
            {(["name", "date", "budget"] as const).map(key => <label key={key} className="grid gap-1">
              {t("party18." + key)}
              <input required type={{ name: "text", date: "date", budget: "number" }[key]}
                maxLength={120} min={key === "budget" ? 0 : undefined} step={key === "budget" ? "0.01" : undefined}
                value={partyDetails[key]} onChange={e => setPartyDetails({ ...partyDetails, [key]: e.target.value })} />
            </label>)}
            <button disabled={saving} className="app-button app-button--primary">{t("party18.start")}</button>
          </form>
        ) : <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {visibleEvents.map((event) => {
            const route = plannerRoute(event.slug);
            const isReady = event.capability.availabilityStatus === "READY" || !!route;
            const isSelected = selected === event.slug;
            return (
              <button
                key={event.slug}
                type="button"
                disabled={!isReady || saving}
                className={`group relative overflow-hidden rounded-2xl border bg-white transition-all focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-bg ${
                  isReady
                    ? isSelected
                      ? "border-primary shadow-lg"
                      : "border-border shadow-sm hover:border-primary"
                    : "cursor-not-allowed border-border/60 opacity-75"
                }`}
                onClick={() => route ? router.push(route) : event.slug === "eighteenth" ? setSelected(event.slug) : void handleSelect(event.slug)}
                aria-pressed={isSelected}
                aria-disabled={!isReady}
                aria-describedby={!isReady ? `event-type-${event.slug}-status` : undefined}
              >
                <div className="relative min-h-44 w-full bg-linear-to-br from-[#f7f1ec] to-[#e1ece5]">
                  <div className="absolute inset-0 flex flex-col justify-between p-5 text-left text-fg">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2 text-lg font-semibold">
                          <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-2xl shadow-soft-sm">
                            {event.emoji}
                          </span>
                          <span>{event.label}</span>
                        </div>
                        <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${
                          isReady ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"
                        }`}>
                          {isReady ? statusCopy.ready : statusCopy.comingSoon}
                        </span>
                      </div>
                      {!isReady && <p id={`event-type-${event.slug}-status`} className="mt-4 text-sm text-muted-fg">{event.capability.description[language]}</p>}
                    </div>
                    <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-muted-fg">
                      <span>{isReady ? (isSelected ? statusCopy.selected : statusCopy.start) : statusCopy.description}</span>
                      {isReady && <span aria-hidden="true" className="text-base">→</span>}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>}

        {saving && <p className="mt-6 text-center font-semibold text-[#7A8A74]">{statusCopy.creating}</p>}
        {error && <p className="mt-6 text-center font-semibold text-red-600" role="alert">{error}</p>}
      </div>
    </main>
  );
}
