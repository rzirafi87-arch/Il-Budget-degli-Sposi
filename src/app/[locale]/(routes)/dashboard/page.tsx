"use client";

import PartyDashboard from "@/components/dashboard/PartyDashboard";
import ExampleBudget from "@/features/events/celebrations/ExampleBudget";
import BudgetIdeas from "@/features/events/celebrations/BudgetIdeas";
import BudgetFocusHint, { BudgetFocus } from "@/components/dashboard/BudgetFocusHint";
import BudgetItemsSection from "@/components/dashboard/BudgetItemsSection";
import BudgetSummary from "@/components/dashboard/BudgetSummary";
import BudgetAdvisor from "@/components/dashboard/BudgetAdvisor";
import ProgressiveSetup from "@/components/dashboard/ProgressiveSetup";
import ChecklistSection from "@/components/dashboard/ChecklistSection";
import LocalizedWeddingSection, { LocalizedWeddingData } from "@/components/dashboard/LocalizedWeddingSection";
import TraditionsSection from "@/components/dashboard/TraditionsSection";
import Page from "@/components/layout/Page";
import { AppButton, AppButtonLink } from "@/components/ui/AppButton";
import { AppCard } from "@/components/ui/AppCard";
import { LoadingState } from "@/components/ui/LoadingState";
import { PageHeader } from "@/components/ui/PageHeader";
import { eventLabel } from "@/features/events/celebrations/navigationCopy";
import PageInfoNote from "@/components/PageInfoNote";
import { getOnboardingStatus, OnboardingError } from "@/lib/onboardingClient";
import { onboardingDestination } from "@/lib/onboardingRouting";
import { getBrowserClient } from "@/lib/supabaseBrowser";
import { buildLocalizedPath } from "@/lib/localizedPath";
import { useLocale, useTranslations } from "next-intl";
import { Church, FileText, Landmark, LayoutDashboard, Lightbulb, Plane, RotateCw, Save, Sparkles, Store, Video } from "lucide-react";
import { useRouter } from "next/navigation";

import { useEffect, useMemo, useState } from "react";

// Inline type definitions for local state
type BudgetItem = { name: string; amount?: number };
type ChecklistModule = { module_name: string; is_required: boolean };
type Tradition = { name: string; description: string };
type LocationRole = "reception" | "ceremony" | "accommodation" | "party" | "other";
type PlanningDecision = "undecided" | "selected";
type PlanningSelections = {
  church: { churches: { name: string } | null } | null;
  locations: Array<{ location_role: string; locations: { name: string } | null }>;
  suppliers: Array<{ id: string; suppliers: { name: string } | null }>;
  decision: { church: PlanningDecision; locationsByRole: Record<LocationRole, PlanningDecision>; suppliers: PlanningDecision };
};

const LOCATION_ROLES: LocationRole[] = ["reception", "ceremony", "accommodation", "party", "other"];
const EMPTY_PLANNING_SELECTIONS: PlanningSelections = {
  church: null,
  locations: [],
  suppliers: [],
  decision: {
    church: "undecided",
    locationsByRole: { reception: "undecided", ceremony: "undecided", accommodation: "undecided", party: "undecided", other: "undecided" },
    suppliers: "undecided",
  },
};


export const dynamic = "force-dynamic";

export default function DashboardPage() {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("runtimeUi.dashboard");
  const planningT = useTranslations("branch49Planning");
  // All hooks at the top - before any conditional returns
  const [brideBudget, setBrideBudget] = useState<number>(0);
  const [groomBudget, setGroomBudget] = useState<number>(0);
  const [weddingDate, setWeddingDate] = useState<string>("");
  const [checkedChecklist, setCheckedChecklist] = useState<{ [k: string]: boolean }>({});
  const [budgetItems, setBudgetItems] = useState<BudgetItem[]>([]);
  const [checklist, setChecklist] = useState<ChecklistModule[]>([]);
  const [traditions, setTraditions] = useState<Tradition[]>([]);
  const [localized, setLocalized] = useState<LocalizedWeddingData | null>(null);
  const [budgetFocus, setBudgetFocus] = useState<BudgetFocus | null>(null);
  const [savingBudget, setSavingBudget] = useState(false);
  const [routeStatus, setRouteStatus] = useState<"loading" | "ready" | "redirecting" | "error">("loading");
  const [routeError, setRouteError] = useState<string | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [clientPrefs, setClientPrefs] = useState({ language: "", country: "", eventType: "" });
  const [planningSelections, setPlanningSelections] = useState<PlanningSelections>(EMPTY_PLANNING_SELECTIONS);

  const userLang = clientPrefs.language;
  const userCountry = clientPrefs.country;
  const userEventType = clientPrefs.eventType;
  const normalizedEventType = userEventType || "";

  useEffect(() => {
    let active = true;

    const resolveAccess = async () => {
      try {
        const status = await getOnboardingStatus();
        if (!active) return;

        if (status.kind !== "complete") {
          setRouteStatus("redirecting");
          const destination = onboardingDestination(status);
          router.replace(buildLocalizedPath(locale, destination));
          return;
        }

        const storedLanguage = localStorage.getItem("language") || document.cookie.match(/(?:^|; )language=([^;]+)/)?.[1];
        const storedCountry = localStorage.getItem("country") || document.cookie.match(/(?:^|; )country=([^;]+)/)?.[1];
        const storedEventType = localStorage.getItem("eventType") || document.cookie.match(/(?:^|; )eventType=([^;]+)/)?.[1];
        const eventTypeAliases: Record<string, string> = {
          babyshower: "baby-shower",
          engagement: "engagement-party",
        };
        const eventType = eventTypeAliases[status.event.event_type || ""] || status.event.event_type || storedEventType || "wedding";
        // UI locale is authoritative for presentation. Event/invitation language is separate event data.
        const language = locale || storedLanguage || "it";
        const country = status.event.country || storedCountry || "it";

        localStorage.setItem("language", language);
        localStorage.setItem("country", country);
        localStorage.setItem("eventType", eventType);
        document.cookie = `language=${language}; Path=/; Max-Age=15552000; SameSite=Lax`;
        document.cookie = `country=${country}; Path=/; Max-Age=15552000; SameSite=Lax`;
        document.cookie = `eventType=${eventType}; Path=/; Max-Age=15552000; SameSite=Lax`;

        setClientPrefs({
          language,
          country,
          eventType,
        });
        setAccessToken(status.accessToken);
        setRouteStatus("ready");
      } catch (cause) {
        if (!active) return;
        setRouteError(cause instanceof OnboardingError ? cause.code : "DASHBOARD_LOAD_FAILED");
        setRouteStatus("error");
      }
    };

    void resolveAccess();
    return () => {
      active = false;
    };
  }, [locale, router]);
  const effectiveEventType = normalizedEventType || "wedding";
  const isWedding = effectiveEventType === "wedding";
  // Locale corrente (mockato nei test). Fallback a 'it' se vuoto

  const isReady = useMemo(
    () => routeStatus === "ready" && !!userLang && !!userCountry && !!normalizedEventType,
    [routeStatus, userLang, userCountry, normalizedEventType]
  );
  const totalBudget = (brideBudget || 0) + (groomBudget || 0);
  const countryState = userCountry;

  // Fetch dashboard data from API endpoints
  useEffect(() => {
    if (!isReady || (process.env.NEXT_PUBLIC_EIGHTEENTH_PREVIEW === "1" && effectiveEventType === "eighteenth")) return;

    let active = true;
    (async () => {
      try {
        const headers: Record<string, string> = accessToken ? { Authorization: `Bearer ${accessToken}` } : {};
        const country = userCountry || "it";

        if (isWedding && accessToken) {
          try {
            const res = await fetch("/api/my/planning-selections", { headers, cache: "no-store" });
            const json = await res.json();
            if (active && res.ok) setPlanningSelections({
              church: json.church || null,
              locations: json.locations || [],
              suppliers: json.suppliers || [],
              decision: json.decision || EMPTY_PLANNING_SELECTIONS.decision,
            });
          } catch { /* The catalog cards remain useful as navigation fallback. */ }
        }

        // Budget Items
        try {
          const res = await fetch(`/api/budget-items?country=${encodeURIComponent(country)}`, { headers });
          const json = await res.json();
          if (active && Array.isArray(json?.items)) {
            setBudgetItems(
              json.items.map((it: Record<string, unknown>) => ({
                name: String(it.name || it.item_name || it.title || t("fallbackItem")),
                amount: typeof it.amount === "number" ? it.amount : undefined,
              }))
            );
          }
        } catch {
          // Ignore error
        }

        // Checklist modules
        try {
          const res = await fetch(`/api/checklist-modules?country=${encodeURIComponent(country)}`);
          const json = await res.json();
          if (active && Array.isArray(json?.modules)) {
            setChecklist(
              json.modules.map((m: Record<string, unknown>) => ({
                module_name: String(m.module_name || m.name || m.title || t("fallbackActivity")),
                is_required: Boolean(m.is_required),
              }))
            );
          }
        } catch {
          // Ignore error
        }

        // Traditions
        try {
          const res = await fetch(`/api/traditions?country=${encodeURIComponent(country)}`);
          const json = await res.json();
          if (active && Array.isArray(json?.traditions)) {
            setTraditions(
              json.traditions.map((t: Record<string, unknown>) => ({
                name: String(t.name || t.title || "TRADITION"),
                description: String(t.description || t.desc || ""),
              }))
            );
          }
        } catch {
          // Ignore error
        }

        // Localized presets (wedding only)
        if (isWedding) {
          try {
            const res = await fetch(`/api/my/wedding/localized?country=${encodeURIComponent(country)}&event=wedding`, { headers });
            const json = await res.json();
            if (active && json?.ok && json?.data) {
              setLocalized(json.data as LocalizedWeddingData);
            }
          } catch {
            // ignore
          }

          // Budget focus (slim endpoint)
          try {
            const res = await fetch(`/api/my/wedding/budget-focus?country=${encodeURIComponent(country)}&event=wedding`, { headers });
            const json = await res.json();
            if (active && json?.ok && json?.budget) {
              setBudgetFocus(json.budget as BudgetFocus);
            }
          } catch {
            // ignore
          }
        } else {
          setLocalized(null);
          setBudgetFocus(null);
        }
      } catch {
        // ignore, keep minimal UI
      }
    })();
    return () => {
      active = false;
    };
  }, [accessToken, userCountry, effectiveEventType, isReady, isWedding, t]);

  // Funzione per salvare il budget in Idea di Budget
  async function handleSaveBudget() {
    setSavingBudget(true);
    try {
      const { data: sessionData } = await getBrowserClient().auth.getSession();
      const jwt = sessionData.session?.access_token;
      if (!jwt) {
        alert(t("authRequired"));
        return;
      }

      const headers: HeadersInit = {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${jwt}`
      };

      // Salva il budget usando l'endpoint esistente
      const budgetPayload = {
        totalBudget: totalBudget,
        brideBudget: brideBudget,
        groomBudget: groomBudget,
        weddingDate: weddingDate,
        rows: budgetItems.map(item => ({
          category: item.name.split(" - ")[0] || "Varie",
          subcategory: item.name.split(" - ")[1] || item.name,
          supplier: "",
          amount: item.amount || 0,
          spendType: "common",
          notes: ""
        }))
      };

      const response = await fetch("/api/my/dashboard", {
        method: "POST",
        headers,
        body: JSON.stringify(budgetPayload)
      });

      if (!response.ok) {
        throw new Error("DASHBOARD_BUDGET_SAVE_FAILED");
      }

      alert(t("budgetSaved"));
    } catch (error) {
      console.error("Errore nel salvataggio:", error);
      alert(t("budgetSaveFailed"));
    } finally {
      setSavingBudget(false);
    }
  }

  if (routeStatus === "error") {
    return (
      <AppCard className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center" padding="lg">
        <span className="app-page-header__icon"><LayoutDashboard size={24} aria-hidden /></span>
        <h1 className="text-xl font-semibold">{t("loadFailed")}</h1>
        <p className="max-w-md text-muted-fg">{t(`errors.${routeError || "DASHBOARD_LOAD_FAILED"}`)}</p>
        <AppButton onClick={() => window.location.reload()}>
          <RotateCw size={18} aria-hidden />
          {t("retry")}
        </AppButton>
      </AppCard>
    );
  }

  if (!isReady) {
    return <LoadingState label={t("loading")} cards={3} />;
  }

  if (process.env.NEXT_PUBLIC_EIGHTEENTH_PREVIEW === "1" && effectiveEventType === "eighteenth" && accessToken) return <PartyDashboard token={accessToken} country={countryState} />;

  return (
    <Page>
      <PageHeader
        eyebrow={eventLabel(locale, effectiveEventType)}
        title={t("title")}
        description={t("description")}
        icon={<LayoutDashboard size={24} aria-hidden />}
      />

      <ProgressiveSetup />

      <PageInfoNote
        icon="📊"
        title={t("info.title")}
        description={t("info.description")}
        tips={[
          t("info.tips.budgetDate"), t("info.tips.split"), t("info.tips.customize"), t("info.tips.ideas")
        ]}
        eventTypeSpecific={{
          wedding: t("info.events.wedding"), baptism: t("info.events.baptism"), communion: t("info.events.communion"), confirmation: t("info.events.confirmation"), birthday: t("info.events.birthday"), eighteenth: t("info.events.eighteenth"), graduation: t("info.events.graduation")
        }}
      />

      <BudgetSummary
        brideBudget={brideBudget}
        groomBudget={groomBudget}
        totalBudget={totalBudget}
        weddingDate={weddingDate}
        countryState={countryState}
        eventType={effectiveEventType}
        setBrideBudget={setBrideBudget}
        setGroomBudget={setGroomBudget}
        setWeddingDate={setWeddingDate}
      />

      <BudgetAdvisor totalBudget={totalBudget} country={countryState} />
      {(isWedding || effectiveEventType === "eighteenth" || effectiveEventType === "baptism") && <ExampleBudget eventType={effectiveEventType as "wedding" | "eighteenth" | "baptism"} country={countryState} locale={locale} className="mb-6" />}
      {(isWedding || effectiveEventType === "eighteenth" || effectiveEventType === "baptism") && <BudgetIdeas eventType={effectiveEventType as "wedding" | "eighteenth" | "baptism"} country={countryState} locale={locale} className="mb-6" />}

      {isWedding && <section className="mb-8" aria-label={planningT("dashboard.label")}>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <AppCard padding="md"><div className="flex items-start gap-3"><span className="app-page-header__icon"><Church size={21} aria-hidden /></span><div className="min-w-0 flex-1"><p className="app-eyebrow">{planningT("dashboard.church")}</p><h2 className="break-words text-lg">{planningSelections.church?.churches?.name || planningT("status.undecided")}</h2><p className="mt-1 text-sm text-muted-fg">{planningT(`status.${planningSelections.decision.church}`)}</p><AppButtonLink href={`/${locale}/chiese`} variant="secondary" className="mt-3">{planningT("dashboard.openChurches")}</AppButtonLink></div></div></AppCard>
          {LOCATION_ROLES.map((role) => {
            const selected = planningSelections.locations.find((item) => item.location_role === role);
            const decision = planningSelections.decision.locationsByRole[role] || "undecided";
            return <AppCard key={role} padding="md"><div className="flex items-start gap-3"><span className="app-page-header__icon"><Landmark size={21} aria-hidden /></span><div className="min-w-0 flex-1"><p className="app-eyebrow">{planningT(`location.roles.${role}`)}</p><h2 className="break-words text-lg">{selected?.locations?.name || planningT("status.undecided")}</h2><p className="mt-1 text-sm text-muted-fg">{planningT(`status.${decision}`)}</p><AppButtonLink href={`/${locale}/location?role=${role}`} variant="secondary" className="mt-3">{planningT("dashboard.openLocations")}</AppButtonLink></div></div></AppCard>;
          })}
          <AppCard padding="md"><div className="flex items-start gap-3"><span className="app-page-header__icon"><Store size={21} aria-hidden /></span><div className="min-w-0 flex-1"><p className="app-eyebrow">{planningT("dashboard.suppliers")}</p><h2 className="break-words text-lg">{planningSelections.suppliers.length > 0 ? planningT("supplier.selectedCount", { count: planningSelections.suppliers.length }) : planningT("status.undecided")}</h2><p className="mt-1 text-sm text-muted-fg">{planningT(`status.${planningSelections.decision.suppliers || "undecided"}`)}</p><AppButtonLink href={`/${locale}/fornitori`} variant="secondary" className="mt-3">{planningT("dashboard.openSuppliers")}</AppButtonLink></div></div></AppCard>
        </div>
      </section>}

      {/* Azioni principali: Salva, PDF, Video */}
      <section className="mb-8 mt-5" aria-labelledby="dashboard-actions-title">
        <div className="mb-3 flex items-end justify-between gap-4">
          <div>
            <p className="app-eyebrow">{t("actions.eyebrow")}</p>
            <h2 id="dashboard-actions-title" className="text-xl">{t("actions.title")}</h2>
          </div>
        </div>
        <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-3">
        <AppButton
          onClick={handleSaveBudget}
          loading={savingBudget}
          className="min-h-24 flex-col"
        >
          <Save size={22} aria-hidden />
          <span>{t("actions.save")}</span>
        </AppButton>
        <AppButton
          variant="outline"
          className="min-h-24 flex-col"
          disabled
          title={t("actions.preparing")}
        >
          <FileText size={22} aria-hidden />
          <span>{t("actions.pdf")}</span>
          <span className="text-xs font-normal">{t("actions.comingSoon")}</span>
        </AppButton>
        <AppButton
          variant="outline"
          className="min-h-24 flex-col"
          disabled
          title={t("actions.preparing")}
        >
          <Video size={22} aria-hidden />
          <span>{t("actions.video")}</span>
          <span className="text-xs font-normal">{t("actions.comingSoon")}</span>
        </AppButton>
        </div>
      </section>

      <BudgetItemsSection budgetItems={budgetItems} />

      {/* Idea di Budget quick access card */}
      <AppCard className="mb-4" padding="md">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-start gap-3 text-center sm:text-left">
            <span className="app-page-header__icon"><Lightbulb size={22} aria-hidden /></span>
            <div>
              <h3 className="font-semibold text-lg">{t("idea.title")}</h3>
              <p className="text-sm text-muted-fg">{t("idea.description")}</p>
            </div>
          </div>
          <div className="mt-4 flex justify-center sm:mt-0">
            <AppButtonLink href={`/${locale}/idea-di-budget`} variant="secondary">{t("idea.open")}</AppButtonLink>
          </div>
        </div>
      </AppCard>

      {/* Budget focus hint (wedding only) */}
      {isWedding && <BudgetFocusHint budget={budgetFocus} />}

      {/* Viaggio di Nozze quick access card - solo per Matrimonio */}
      {isWedding && (
        <AppCard className="mb-4" padding="md">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
            <div className="flex items-start gap-3 text-center sm:text-left">
              <span className="app-page-header__icon"><Plane size={22} aria-hidden /></span>
              <div>
                <h3 className="font-semibold text-lg">{t("honeymoon.title")}</h3>
                <p className="text-sm text-muted-fg">{t("honeymoon.description")}</p>
              </div>
            </div>
            <div className="mt-4 flex justify-center sm:mt-0">
              <AppButtonLink href={`/${locale}/suggerimenti/viaggio-di-nozze`} variant="secondary">{t("honeymoon.open")}</AppButtonLink>
            </div>
          </div>
        </AppCard>
      )}

      {/* Suggerimenti & Consigli quick access card */}
      <AppCard className="mb-6" padding="md">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-start gap-3 text-center sm:text-left">
            <span className="app-page-header__icon"><Sparkles size={22} aria-hidden /></span>
            <div>
              <h3 className="font-semibold text-lg">{t("suggestions.title")}</h3>
              <p className="text-sm text-muted-fg">{t("suggestions.description")}</p>
            </div>
          </div>
          <div className="mt-4 flex justify-center sm:mt-0">
            <AppButtonLink href={`/${locale}/suggerimenti`} variant="secondary">{t("suggestions.open")}</AppButtonLink>
          </div>
        </div>
      </AppCard>

      <ChecklistSection
        checklist={checklist}
        checkedChecklist={checkedChecklist}
        setCheckedChecklist={setCheckedChecklist}
      />
      <TraditionsSection traditions={traditions} />
      {isWedding && <LocalizedWeddingSection data={localized} />}
      {/* Timeline e Agenda sono visibili solo nella pagina /timeline e nei preferiti */}
    </Page>
  );
}
