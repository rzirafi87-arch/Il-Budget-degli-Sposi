'use client';
import { useState } from 'react';
import type { CelebrationLocale } from './model';
import type { Command, Expense } from './workspace';
import { categoryLabel } from './categories';
import { ideasFor, type PricedIdea } from './ideas';
import { isExampleCountry, type ExampleEventType } from './nationalBudgets';

type Copy = { title: string; hint: string; range: string; perGuest: string; add: string; added: string; amountLater: string; source: string };
const copies: Record<CelebrationLocale, Copy> = {
  it: { title: 'Idee con il prezzo', hint: 'Idee viste nelle tendenze del momento, con quanto costano di solito in {country}. Premi «Aggiungi al budget» per aprire la spesa già compilata: puoi cambiare l’importo prima di salvarla.', range: 'Di solito da {low} a {high}', perGuest: '{low}-{high} a persona × {count}', add: 'Aggiungi al budget', added: 'Già nel budget', amountLater: 'Le spese sono in un’altra moneta: l’idea si aggiunge senza importo.', source: 'Prezzi indicativi, da confermare con un preventivo.' },
  en: { title: 'Ideas with a price', hint: 'Ideas from current trends, with what they usually cost in {country}. Tap “Add to budget” to open the expense already filled in: you can change the amount before saving it.', range: 'Usually {low} to {high}', perGuest: '{low}-{high} per person × {count}', add: 'Add to budget', added: 'Already in the budget', amountLater: 'Expenses use another currency: the idea is added without an amount.', source: 'Indicative prices, to be confirmed with a quote.' },
  fr: { title: 'Idées avec leur prix', hint: 'Des idées tirées des tendances du moment, avec leur coût habituel en {country}. Touchez « Ajouter au budget » pour ouvrir la dépense déjà remplie : vous pouvez changer le montant avant de l’enregistrer.', range: 'En général de {low} à {high}', perGuest: '{low}-{high} par personne × {count}', add: 'Ajouter au budget', added: 'Déjà dans le budget', amountLater: 'Les dépenses sont dans une autre monnaie : l’idée est ajoutée sans montant.', source: 'Prix indicatifs, à confirmer par un devis.' },
  es: { title: 'Ideas con precio', hint: 'Ideas de las tendencias del momento, con lo que suelen costar en {country}. Pulsa «Añadir al presupuesto» para abrir el gasto ya rellenado: puedes cambiar el importe antes de guardarlo.', range: 'Normalmente de {low} a {high}', perGuest: '{low}-{high} por persona × {count}', add: 'Añadir al presupuesto', added: 'Ya en el presupuesto', amountLater: 'Los gastos están en otra moneda: la idea se añade sin importe.', source: 'Precios orientativos, a confirmar con un presupuesto.' },
  de: { title: 'Ideen mit Preis', hint: 'Ideen aus aktuellen Trends, mit dem, was sie in {country} meist kosten. Tippe auf „Zum Budget hinzufügen“, um die Ausgabe vorausgefüllt zu öffnen: Du kannst den Betrag vor dem Speichern ändern.', range: 'Meist {low} bis {high}', perGuest: '{low}-{high} pro Person × {count}', add: 'Zum Budget hinzufügen', added: 'Schon im Budget', amountLater: 'Die Ausgaben sind in einer anderen Währung: Die Idee wird ohne Betrag hinzugefügt.', source: 'Richtpreise, per Angebot zu bestätigen.' },
};
export function budgetIdeasCopy(locale: string): Copy {
  return copies[(Object.hasOwn(copies, locale) ? locale : 'it') as CelebrationLocale];
}
const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ''));
const same = (a: string, b: string) => a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase();

/** An idea counts as added when an expense of its category carries its title. */
export function ideaAdded(idea: Pick<PricedIdea, 'category' | 'title'>, expenses: readonly Pick<Expense, 'category' | 'subcategory' | 'description'>[]) {
  return expenses.some(e => e.category === idea.category && (same(e.subcategory, idea.title) || same(e.description, idea.title)));
}
/** Quote expense for an idea; the amount is left empty when the budget uses another currency. */
export function ideaCommand(idea: PricedIdea, budgetCurrency: string | null | undefined): Command {
  const title = idea.title.slice(0, 120);
  return { kind: 'expense', id: crypto.randomUUID(), category: idea.category, subcategory: title, description: title, supplier: '', amount: (budgetCurrency || 'EUR') === idea.currency ? idea.suggested : 0, stage: 'quote', savedSupplierId: null, share: 'common' };
}

/** Without onAdd (wedding, baptism, eighteenth planners) the ideas are read-only. */
type Props = { eventType: ExampleEventType; country: string | null | undefined; locale: string; people?: number; currency?: string | null; expenses?: Expense[]; disabled?: boolean; onAdd?: (command: Command, ideaKey: string) => void; className?: string; initiallyOpen?: boolean };
export default function BudgetIdeas({ eventType, country, locale, people = 0, currency = null, expenses = [], disabled = false, onAdd, className = '', initiallyOpen = false }: Props) {
  const [open, setOpen] = useState(initiallyOpen);
  const t = budgetIdeasCopy(locale), ideas = ideasFor(eventType, country, locale, people);
  const code = ideas[0]?.currency;
  const money = (value: number) => new Intl.NumberFormat(locale, { style: 'currency', currency: code || 'EUR', maximumFractionDigits: value < 10 ? 2 : 0 }).format(value);
  const upper = (country || '').toUpperCase(), region = isExampleCountry(upper) ? upper : 'IT';
  let countryName: string = region;
  try { countryName = new Intl.DisplayNames([locale], { type: 'region' }).of(region) || region; } catch { /* keep the code */ }
  const otherCurrency = Boolean(onAdd) && (currency || 'EUR') !== code;
  return <details className={`${className} min-w-0 rounded-2xl border bg-white p-4`} open={open} onToggle={e => setOpen((e.target as HTMLDetailsElement).open)}>
    <summary className="min-h-11 cursor-pointer text-lg font-semibold">{t.title}</summary>
    {open && <div className="mt-3 grid min-w-0 gap-3">
      <p className="text-sm">{fill(t.hint, { country: countryName })}</p>
      {otherCurrency && <p className="text-sm">{t.amountLater}</p>}
      <ul className="grid gap-3">{ideas.map(idea => {
        const added = ideaAdded(idea, expenses);
        return <li key={idea.key} id={`budget-idea-${idea.key}`} className="grid min-w-0 scroll-mt-40 gap-1 rounded-xl border p-3">
          <span className="break-words font-semibold">{idea.title}</span>
          <span className="break-words text-sm">{idea.note}</span>
          <span className="text-sm text-gray-600">{categoryLabel(idea.category, locale)}</span>
          <span className="font-medium">{fill(t.range, { low: money(idea.low), high: money(idea.high) })}</span>
          {idea.perGuest && <span className="text-sm text-gray-600">{fill(t.perGuest, { low: money(idea.unitLow), high: money(idea.unitHigh), count: idea.people })}</span>}
          {onAdd && (added ? <span className="text-sm font-medium">✓ {t.added}</span>
            : <button type="button" className="app-button app-button--outline min-h-11 justify-self-start" disabled={disabled} onClick={() => onAdd(ideaCommand(idea, currency), idea.key)}>{t.add}</button>)}
        </li>;
      })}</ul>
      <p className="text-sm text-gray-600">{t.source}</p>
    </div>}
  </details>;
}
