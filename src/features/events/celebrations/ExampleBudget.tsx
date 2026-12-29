'use client';
import { useState } from 'react';
import type { CelebrationLocale, CelebrationType } from './model';
import type { Command, Expense } from './workspace';
import { categoryLabel } from './categories';
import { exampleBudget, storableCurrencies } from './nationalBudgets';

type Copy = { title: string; hint: string; total: string; range: string; guests: string; use: string; currencyLater: string; otherCurrency: string };
const copies: Record<CelebrationLocale, Copy> = {
  it: { title: 'Budget di esempio in {country}', hint: 'Una stima indicativa di quanto si spende di solito per questo evento nella nazione della festa, nella sua moneta. Non viene salvata: puoi solo usarne il totale come budget.', total: 'Totale di esempio', range: 'Di solito tra {low} e {high}', guests: 'Calcolato per {count} persone', use: 'Usa questo totale come budget', currencyLater: 'Questa moneta non si può ancora scegliere per il budget: il totale resta solo come esempio.', otherCurrency: 'Le spese sono già in un’altra moneta: il totale resta solo come esempio.' },
  en: { title: 'Example budget in {country}', hint: 'An indicative estimate of what this event usually costs in the event’s country, in its currency. It is not saved: you can only use its total as your budget.', total: 'Example total', range: 'Usually between {low} and {high}', guests: 'Worked out for {count} people', use: 'Use this total as budget', currencyLater: 'This currency cannot be chosen for the budget yet: the total stays an example.', otherCurrency: 'Expenses already use another currency: the total stays an example.' },
  fr: { title: 'Budget d’exemple en {country}', hint: 'Une estimation indicative de ce que coûte d’habitude cet événement dans le pays de la fête, dans sa monnaie. Elle n’est pas enregistrée : vous pouvez seulement utiliser son total comme budget.', total: 'Total d’exemple', range: 'En général entre {low} et {high}', guests: 'Calculé pour {count} personnes', use: 'Utiliser ce total comme budget', currencyLater: 'Cette monnaie ne peut pas encore être choisie pour le budget : le total reste un exemple.', otherCurrency: 'Les dépenses sont déjà dans une autre monnaie : le total reste un exemple.' },
  es: { title: 'Presupuesto de ejemplo en {country}', hint: 'Una estimación orientativa de lo que suele costar este evento en el país de la fiesta, en su moneda. No se guarda: solo puedes usar su total como presupuesto.', total: 'Total de ejemplo', range: 'Normalmente entre {low} y {high}', guests: 'Calculado para {count} personas', use: 'Usar este total como presupuesto', currencyLater: 'Esta moneda aún no se puede elegir para el presupuesto: el total queda como ejemplo.', otherCurrency: 'Los gastos ya están en otra moneda: el total queda como ejemplo.' },
  de: { title: 'Beispielbudget in {country}', hint: 'Eine grobe Schätzung, was diese Feier im Land der Feier meist kostet, in dessen Währung. Sie wird nicht gespeichert: Du kannst nur die Summe als Budget übernehmen.', total: 'Beispielsumme', range: 'Meist zwischen {low} und {high}', guests: 'Berechnet für {count} Personen', use: 'Diese Summe als Budget übernehmen', currencyLater: 'Diese Währung ist für das Budget noch nicht wählbar: Die Summe bleibt ein Beispiel.', otherCurrency: 'Die Ausgaben sind schon in einer anderen Währung: Die Summe bleibt ein Beispiel.' },
};
export function exampleBudgetCopy(locale: string): Copy {
  return copies[(Object.hasOwn(copies, locale) ? locale : 'it') as CelebrationLocale];
}
const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ''));

type Props = { eventType: CelebrationType; country: string | null | undefined; locale: string; currency: string | null; expenses: Pick<Expense, 'id'>[]; disabled: boolean; onUse: (command: Command) => void };
/** Read-only national example; the only action opens the budget form prefilled with its total and currency (the user still saves). */
export default function ExampleBudget({ eventType, country, locale, currency, expenses, disabled, onUse }: Props) {
  const [open, setOpen] = useState(false);
  const t = exampleBudgetCopy(locale), example = exampleBudget(eventType, country);
  const money = (value: number) => new Intl.NumberFormat(locale, { style: 'currency', currency: example.currency, maximumFractionDigits: 0 }).format(value);
  let countryName: string = example.country;
  try { countryName = new Intl.DisplayNames([locale], { type: 'region' }).of(example.country) || example.country; } catch { /* keep the code */ }
  const storable = (storableCurrencies as readonly string[]).includes(example.currency);
  const sameCurrency = !expenses.length || (currency || 'EUR') === example.currency;
  return <details className="mt-4 min-w-0 rounded-2xl border bg-white p-4" open={open} onToggle={e => setOpen((e.target as HTMLDetailsElement).open)}>
    <summary className="min-h-11 cursor-pointer font-semibold">{fill(t.title, { country: countryName })}</summary>
    {open && <div className="mt-3 grid min-w-0 gap-3">
      <p className="text-sm">{t.hint}</p>
      <p><span className="block text-sm">{t.total}</span><span className="text-xl font-semibold">{money(example.total)}</span></p>
      <p className="text-sm text-gray-600">{fill(t.range, { low: money(example.low), high: money(example.high) })} · {fill(t.guests, { count: example.guests })}</p>
      <ul className="grid gap-2">{example.rows.map(row => <li key={row.category} className="flex min-w-0 flex-wrap justify-between gap-2 rounded-xl border p-3 text-sm"><span className="min-w-0 break-words font-medium">{categoryLabel(row.category, locale)}</span><span>{money(row.amount)}</span></li>)}</ul>
      {!storable ? <p className="text-sm">{t.currencyLater}</p> : !sameCurrency ? <p className="text-sm">{t.otherCurrency}</p>
        : <button type="button" className="app-button app-button--outline min-h-11" disabled={disabled} onClick={() => onUse({ kind: 'budget', totalBudget: example.total, currency: example.currency })}>{t.use}</button>}
    </div>}
  </details>;
}
