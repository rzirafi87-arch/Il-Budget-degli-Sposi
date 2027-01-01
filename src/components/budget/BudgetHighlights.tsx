"use client";

import { useEffect, useState } from "react";
import BudgetOverview, { type BudgetOverviewData } from "@/features/events/celebrations/BudgetOverview";
import CelebrationGallery from "@/features/events/celebrations/CelebrationGallery";
import { celebrationImages } from "@/features/events/celebrations/images";
import type { CelebrationType } from "@/features/events/celebrations/model";
import { currencyForCountry } from "@/lib/currency";
import { getBrowserClient } from "@/lib/supabaseBrowser";

/**
 * The budget pages open like the celebrations dashboard: how the budget is going (bar, payments
 * month by month, categories) and, beside it, the event photo, the days left and the expenses count.
 * With compact (Idea di budget) only the first card is shown, so the planning list stays close.
 * Figures come from the same APIs the pages already read: /api/my/dashboard and /api/my/expenses.
 */
type Expense = { category?: string; amount?: number; committed?: number; paid?: number; status?: string; date?: string };

type Copy = { days: (n: number) => string; today: string; past: string; noDate: string; expenses: string; approved: string; pending: string; error: string };
const COPY: Record<string, Copy> = {
  it: { days: n => (n === 1 ? "Manca 1 giorno" : `Mancano ${n} giorni`), today: "È oggi!", past: "La festa è passata", noDate: "Imposta la data nella Dashboard per il conto alla rovescia.", expenses: "Spese registrate", approved: "approvate", pending: "in attesa", error: "Non riesco a leggere le cifre del budget. Riprova tra poco." },
  en: { days: n => (n === 1 ? "1 day to go" : `${n} days to go`), today: "It's today!", past: "The day has passed", noDate: "Set the date in the Dashboard to see the countdown.", expenses: "Recorded expenses", approved: "approved", pending: "pending", error: "The budget figures could not be read. Please try again shortly." },
  fr: { days: n => (n === 1 ? "Plus que 1 jour" : `Plus que ${n} jours`), today: "C'est aujourd'hui !", past: "La fête est passée", noDate: "Indiquez la date dans le tableau de bord pour le compte à rebours.", expenses: "Dépenses enregistrées", approved: "validées", pending: "en attente", error: "Impossible de lire les chiffres du budget. Réessayez bientôt." },
  es: { days: n => (n === 1 ? "Falta 1 día" : `Faltan ${n} días`), today: "¡Es hoy!", past: "La fiesta ya pasó", noDate: "Indica la fecha en el panel para ver la cuenta atrás.", expenses: "Gastos registrados", approved: "aprobados", pending: "pendientes", error: "No se pueden leer las cifras del presupuesto. Inténtalo de nuevo en breve." },
  de: { days: n => (n === 1 ? "Noch 1 Tag" : `Noch ${n} Tage`), today: "Heute ist es so weit!", past: "Der Tag ist vorbei", noDate: "Gib das Datum im Dashboard ein, um den Countdown zu sehen.", expenses: "Erfasste Ausgaben", approved: "freigegeben", pending: "offen", error: "Die Budgetzahlen konnten nicht gelesen werden. Bitte später erneut versuchen." },
};
export const budgetHighlightsCopy = (locale: string): Copy => COPY[locale] ?? COPY.it;

const cents = (n: number) => Math.round((Number(n) || 0) * 100);

/** Same figures as the celebrations dashboard: approved = confirmed expenses, quoted = pending ones. */
export function budgetOverviewFromExpenses(totalBudget: number, expenses: Expense[], otherLabel = "Altro"): BudgetOverviewData {
  const cats = new Map<string, { approved: number; paid: number; quoted: number }>();
  let approved = 0, paid = 0, quoted = 0;
  const payments: { date: string; amount: number }[] = [];
  for (const e of expenses) {
    const key = (e.category || "").trim() || otherLabel;
    const row = cats.get(key) ?? { approved: 0, paid: 0, quoted: 0 };
    if (e.status === "approved") {
      const c = cents(e.committed || e.amount || 0), p = cents(e.paid ?? 0);
      approved += c; paid += p; row.approved += c; row.paid += p;
      if (p > 0 && e.date) payments.push({ date: e.date, amount: p / 100 });
    } else if (e.status === "pending") {
      const q = cents(e.amount ?? e.committed ?? 0);
      quoted += q; row.quoted += q;
    } else continue;
    cats.set(key, row);
  }
  return {
    budget: Number(totalBudget) || 0,
    approved: approved / 100,
    paid: paid / 100,
    quoted: quoted / 100,
    payments,
    categories: [...cats].map(([key, r]) => ({ key, label: key, approved: r.approved / 100, paid: r.paid / 100, quoted: r.quoted / 100 })),
  };
}

/** Whole days from today to the event date (negative once it has passed), or null without a date. */
export function daysUntil(date: string | null | undefined, now = new Date()): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(date || "");
  if (!m) return null;
  const event = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((event - today) / 86_400_000);
}

const hasPhotos = (type: string): type is CelebrationType => Boolean(celebrationImages[type as CelebrationType]?.length);

export default function BudgetHighlights({ locale, eventType, country, currency, refreshKey = 0, compact = false, className = "mb-6" }: { locale: string; eventType: string; country?: string | null; currency?: string; refreshKey?: number; compact?: boolean; className?: string }) {
  const t = budgetHighlightsCopy(locale);
  const [state, setState] = useState<{ data: BudgetOverviewData; date: string; approved: number; pending: number; currency: string } | "loading" | "error">("loading");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await getBrowserClient().auth.getSession();
        const jwt = data.session?.access_token;
        const headers: HeadersInit = jwt ? { Authorization: `Bearer ${jwt}` } : {};
        const [dashRes, expRes] = await Promise.all([
          fetch("/api/my/dashboard", { headers, cache: "no-store" }),
          fetch("/api/my/expenses", { headers, cache: "no-store" }),
        ]);
        if (!dashRes.ok || !expRes.ok) throw new Error("BUDGET_HIGHLIGHTS_READ_FAILED");
        const dash = await dashRes.json();
        const exp = await expRes.json();
        const list: Expense[] = Array.isArray(exp?.expenses) ? exp.expenses : [];
        if (!active) return;
        setState({
          data: budgetOverviewFromExpenses(Number(dash?.totalBudget) || 0, list),
          date: typeof dash?.weddingDate === "string" ? dash.weddingDate : "",
          approved: list.filter(e => e.status === "approved").length,
          pending: list.filter(e => e.status === "pending").length,
          // The event currency, when the expenses API sends it; otherwise the page's or the country's.
          currency: typeof exp?.currency === "string" && /^[A-Z]{3}$/.test(exp.currency) ? exp.currency : "",
        });
      } catch {
        if (active) setState("error");
      }
    })();
    return () => { active = false; };
  }, [refreshKey]);

  if (state === "loading") return <div className={`grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)] ${className}`} role="status" aria-busy="true"><div className="app-skeleton h-64 w-full" /><div className="app-skeleton h-64 w-full" /></div>;
  if (state === "error") return <p role="status" className={`budget-overview__card text-sm text-muted-fg ${className}`}>{t.error}</p>;

  const days = daysUntil(state.date);
  const when = days === null ? null : new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" }).format(new Date(`${state.date.slice(0, 10)}T12:00:00`));
  return (
    <section className={`celebration-overview ${compact ? "[&_.budget-overview>article:not(:first-child)]:hidden" : ""} ${className}`} aria-label={t.expenses}>
      <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
        <BudgetOverview locale={locale} currency={state.currency || currency || currencyForCountry(country)} data={state.data} />
        <div className="grid min-w-0 content-start gap-4">
          {hasPhotos(eventType) && <CelebrationGallery type={eventType} locale={locale} />}
          <div className="budget-overview__card">
            {days === null
              ? <p className="text-sm text-muted-fg">{t.noDate}</p>
              : <>
                  <p className="text-3xl font-bold tracking-tight text-fg">{days > 0 ? t.days(days) : days === 0 ? t.today : t.past}</p>
                  <p className="mt-1 text-muted-fg">{when}</p>
                </>}
          </div>
          <div className="budget-overview__card">
            <h3 className="budget-overview__title">{t.expenses}</h3>
            <p className="mt-3 flex items-baseline gap-2"><strong className="text-3xl font-bold text-fg">{state.approved}</strong><span className="text-muted-fg">{t.approved}</span></p>
            {state.approved + state.pending > 0 && <div className="budget-overview__bar !my-3 !h-2.5" aria-hidden>
              {state.approved > 0 && <span style={{ flexGrow: state.approved, background: "var(--event-primary, var(--accent-sage-600))" }} />}
              {state.pending > 0 && <span style={{ flexGrow: state.pending, background: "color-mix(in srgb, var(--event-primary, var(--accent-sage-600)) 42%, var(--surface-primary))" }} />}
            </div>}
            <p className="text-sm text-muted-fg">{t.pending}: {state.pending}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
