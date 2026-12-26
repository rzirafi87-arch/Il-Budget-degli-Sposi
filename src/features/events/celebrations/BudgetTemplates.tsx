'use client';
import { useState } from 'react';
import type { CelebrationType } from './model';
import type { Command, Expense } from './workspace';
import { editorialPlanFor, editorialText } from './editorial';
import { editorialCopy, fill } from './editorialCopy';
import { categoryLabel } from './categories';

type Props = { eventType: CelebrationType; locale: string; expenses: Expense[]; disabled: boolean; onApply: (commands: Command[]) => Promise<void> };

/** Quote expenses (no amount) for the template rows whose category the event does not have yet. */
export function missingTemplateRows(expenses: readonly Pick<Expense, 'category'>[], rows: readonly { category: string }[]) {
  const present = new Set(expenses.map(e => e.category));
  return rows.filter((row, index) => !present.has(row.category) && rows.findIndex(r => r.category === row.category) === index);
}
export function templateCommands(rows: readonly { category: string }[], locale: string): Command[] {
  return rows.map(row => {
    const label = categoryLabel(row.category, locale).slice(0, 120);
    return { kind: 'expense', id: crypto.randomUUID(), category: row.category, subcategory: label, description: label, supplier: '', amount: 0, stage: 'quote', savedSupplierId: null, share: 'common' };
  });
}

/** Editorial budget scenarios as optional templates: preview with example amounts, confirm, then add only missing items. */
export default function BudgetTemplates({ eventType, locale, expenses, disabled, onApply }: Props) {
  const editorial = editorialPlanFor(eventType), t = editorialCopy(locale);
  const [picked, setPicked] = useState(0), [open, setOpen] = useState(false);
  if (!editorial) return null;
  const scenario = editorial.scenarios[Math.min(picked, editorial.scenarios.length - 1)];
  const missing = missingTemplateRows(expenses, scenario.budget.rows);
  const money = (value: number) => new Intl.NumberFormat(locale, { style: 'currency', currency: scenario.budget.currency, maximumFractionDigits: 0 }).format(value);
  async function add() {
    if (!missing.length || !window.confirm(fill(t.addConfirm, { count: missing.length }))) return;
    await onApply(templateCommands(missing, locale));
  }
  return <details className="min-w-0 rounded-2xl border bg-sage-50 p-4" open={open} onToggle={e => setOpen((e.target as HTMLDetailsElement).open)}>
    <summary className="min-h-11 cursor-pointer text-lg font-semibold">{t.budgetTemplates}</summary>
    <div className="mt-3 grid min-w-0 gap-3">
      <p className="text-sm">{t.budgetHint}</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label={t.pick}>{editorial.scenarios.map((s, i) =>
        <button key={s.key} type="button" aria-pressed={i === picked} onClick={() => setPicked(i)} className={`app-button min-h-11 ${i === picked ? 'app-button--primary' : 'app-button--outline'}`}>{editorialText(s.label, locale)}</button>)}
      </div>
      <ul className="grid gap-2">{scenario.budget.rows.map((row, i) => {
        const present = !missing.includes(row);
        return <li key={`${row.category}-${i}`} className="flex min-w-0 flex-wrap justify-between gap-2 rounded-xl border bg-white p-3">
          <span className="min-w-0 break-words font-medium">{present ? '✓ ' : ''}{categoryLabel(row.category, locale)}</span>
          <span className="text-sm text-gray-600">{t.exampleOnly}: {row.quantity > 1 ? `${row.quantity} × ${money(row.unitAmount)} = ` : ''}{money(row.planned)}</span>
        </li>;
      })}</ul>
      <p className="text-sm text-gray-600">{t.exampleOnly}: {money(scenario.budget.cap)} · {fill(t.participants, { count: scenario.budget.participants })}</p>
      {missing.length ? <button type="button" className="app-button app-button--outline min-h-11" disabled={disabled} onClick={() => void add()}>{fill(t.addRows, { count: missing.length })}</button> : <p>{t.nothingToAdd}</p>}
    </div>
  </details>;
}
