'use client';
import { useEffect, useRef, useState } from 'react';

/**
 * "How the budget is going": one segmented bar (paid / approved still to pay / available),
 * cumulative payments month by month against the approved total and the budget, and approved vs paid per category.
 * Colours come from the event theme (--event-primary); every figure is also written, never colour alone.
 */
export type BudgetOverviewData = {
  budget: number;
  approved: number;
  paid: number;
  quoted: number;
  payments: { date: string; amount: number }[];
  categories: { key: string; label: string; approved: number; paid: number; quoted: number }[];
};

type Copy = {
  title: string; total: string; approvedOf: string; within: string; over: string; noBudget: string;
  paid: string; toPay: string; available: string; quotes: string;
  trend: string; trendHint: string; approved: string; budget: string; noPayments: string;
  byCategory: string; byCategoryHint: string; paidShort: string; quotesShort: string; table: string; month: string;
};
const COPY: Record<string, Copy> = {
  it: { title: 'Come sta andando il budget', total: 'Budget totale', approvedOf: 'approvati su', within: 'Nei limiti: restano', over: 'Oltre il budget di', noBudget: 'Imposta il budget totale per vedere quanto ti resta.', paid: 'Pagato', toPay: 'Da pagare', available: 'Disponibile', quotes: 'Preventivi in attesa: {amount}. Entrano nel conto quando li confermi.', trend: 'Andamento', trendHint: 'Pagamenti registrati, mese per mese', approved: 'Approvato', budget: 'Budget', noPayments: 'Quando registri un acconto o un saldo, qui vedi come crescono i pagamenti.', byCategory: 'Spese per categoria', byCategoryHint: 'Approvato e, più scuro, già pagato', paidShort: 'pagati', quotesShort: 'preventivi', table: 'Pagamenti per mese', month: 'Mese' },
  en: { title: 'How the budget is going', total: 'Total budget', approvedOf: 'approved of', within: 'On track:', over: 'Over budget by', noBudget: 'Set the total budget to see what is left.', paid: 'Paid', toPay: 'To pay', available: 'Available', quotes: 'Pending quotes: {amount}. They count once you confirm them.', trend: 'Over time', trendHint: 'Recorded payments, month by month', approved: 'Approved', budget: 'Budget', noPayments: 'Record a deposit or a balance payment to see your payments grow here.', byCategory: 'By category', byCategoryHint: 'Approved and, darker, already paid', paidShort: 'paid', quotesShort: 'quotes', table: 'Payments by month', month: 'Month' },
  fr: { title: 'Où en est le budget', total: 'Budget total', approvedOf: 'validés sur', within: 'Dans les limites : il reste', over: 'Budget dépassé de', noBudget: 'Indiquez le budget total pour voir ce qu’il reste.', paid: 'Payé', toPay: 'À payer', available: 'Disponible', quotes: 'Devis en attente : {amount}. Ils comptent dès que vous les confirmez.', trend: 'Évolution', trendHint: 'Paiements enregistrés, mois par mois', approved: 'Validé', budget: 'Budget', noPayments: 'Enregistrez un acompte ou un solde pour voir vos paiements évoluer ici.', byCategory: 'Par catégorie', byCategoryHint: 'Validé et, plus foncé, déjà payé', paidShort: 'payés', quotesShort: 'devis', table: 'Paiements par mois', month: 'Mois' },
  es: { title: 'Cómo va el presupuesto', total: 'Presupuesto total', approvedOf: 'aprobados de', within: 'Dentro del límite: quedan', over: 'Por encima del presupuesto en', noBudget: 'Indica el presupuesto total para ver cuánto te queda.', paid: 'Pagado', toPay: 'Por pagar', available: 'Disponible', quotes: 'Presupuestos pendientes: {amount}. Cuentan cuando los confirmas.', trend: 'Evolución', trendHint: 'Pagos registrados, mes a mes', approved: 'Aprobado', budget: 'Presupuesto', noPayments: 'Registra un anticipo o un saldo para ver aquí cómo crecen los pagos.', byCategory: 'Por categoría', byCategoryHint: 'Aprobado y, más oscuro, ya pagado', paidShort: 'pagados', quotesShort: 'presupuestos', table: 'Pagos por mes', month: 'Mes' },
  de: { title: 'So läuft das Budget', total: 'Gesamtbudget', approvedOf: 'freigegeben von', within: 'Im Rahmen: übrig', over: 'Budget überschritten um', noBudget: 'Gib das Gesamtbudget ein, um zu sehen, was übrig bleibt.', paid: 'Bezahlt', toPay: 'Offen', available: 'Verfügbar', quotes: 'Offene Angebote: {amount}. Sie zählen, sobald du sie bestätigst.', trend: 'Verlauf', trendHint: 'Erfasste Zahlungen, Monat für Monat', approved: 'Freigegeben', budget: 'Budget', noPayments: 'Erfasse eine Anzahlung oder Restzahlung, um hier den Verlauf zu sehen.', byCategory: 'Nach Kategorie', byCategoryHint: 'Freigegeben und, dunkler, schon bezahlt', paidShort: 'bezahlt', quotesShort: 'Angebote', table: 'Zahlungen pro Monat', month: 'Monat' },
};
export const budgetOverviewCopy = (locale: string): Copy => COPY[locale] ?? COPY.it;

const PRIMARY = 'var(--event-primary, var(--accent-sage-600))';
const TINT = `color-mix(in srgb, ${PRIMARY} 42%, var(--surface-primary, #fff))`;
const TRACK = 'color-mix(in srgb, var(--text-primary, #1d1b19) 9%, var(--surface-primary, #fff))';
const cents = (n: number) => Math.round(n * 100);

/** Cumulative payments at the end of each month, from the first payment month to the last. */
export function monthlyPaid(payments: { date: string; amount: number }[]) {
  const byMonth = new Map<string, number>();
  for (const p of payments) if (/^\d{4}-\d{2}/.test(p.date)) byMonth.set(p.date.slice(0, 7), (byMonth.get(p.date.slice(0, 7)) ?? 0) + cents(p.amount));
  if (!byMonth.size) return [];
  const keys = [...byMonth.keys()].sort();
  let [y, m] = keys[0].split('-').map(Number);
  const last = keys[keys.length - 1], rows: { month: string; total: number }[] = [];
  let total = 0;
  for (;;) {
    const key = `${y}-${String(m).padStart(2, '0')}`;
    total += byMonth.get(key) ?? 0;
    rows.push({ month: key, total: total / 100 });
    if (key >= last || rows.length > 120) break;
    m++; if (m > 12) { m = 1; y++; }
  }
  return rows;
}

/** Currency without cents when the amount is whole, and with thousands separators also on four digits (1.850 €). */
export function overviewMoney(locale: string, currency: string) {
  const whole = new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 0, useGrouping: 'always' } as Intl.NumberFormatOptions);
  const cents = new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: 2, useGrouping: 'always' } as Intl.NumberFormatOptions);
  return (n: number) => (Number.isInteger(Math.round(n * 100) / 100) ? whole : cents).format(n);
}

export default function BudgetOverview({ data, locale, currency }: { data: BudgetOverviewData; locale: string; currency: string }) {
  const t = budgetOverviewCopy(locale), money = overviewMoney(locale, currency);
  const toPay = Math.max(0, (cents(data.approved) - cents(data.paid)) / 100);
  const left = (cents(data.budget) - cents(data.approved)) / 100;
  const scale = Math.max(data.budget, data.approved, data.paid) || 1;
  const segments = [
    { key: 'paid', label: t.paid, value: data.paid, color: PRIMARY },
    { key: 'toPay', label: t.toPay, value: toPay, color: TINT },
    { key: 'available', label: t.available, value: Math.max(0, left), color: TRACK },
  ];
  const pct = (v: number) => `${Math.round((v / scale) * 100)}%`;
  const catMax = Math.max(1, ...data.categories.map(c => Math.max(c.approved, c.paid)));
  return <div className="budget-overview grid min-w-0 gap-4">
    <article className="budget-overview__card">
      <h2 className="budget-overview__title">{t.title}</h2>
      <p className="budget-overview__hint">{t.total} {money(data.budget)}</p>
      <p className="mt-3 flex flex-wrap items-baseline gap-x-2.5 gap-y-1"><strong className="text-3xl font-bold tracking-tight text-fg sm:text-4xl">{money(data.approved)}</strong><span className="text-muted-fg">{t.approvedOf} {money(data.budget)}</span></p>
      {data.budget > 0
        ? <p className={`budget-overview__status ${left < 0 ? 'budget-overview__status--over' : ''}`}><span aria-hidden>{left < 0 ? '!' : '✓'}</span>{left < 0 ? `${t.over} ${money(-left)}` : `${t.within} ${money(left)}`}</p>
        : null}
      <div className="budget-overview__bar" role="img" aria-label={segments.map(s => `${s.label} ${money(s.value)}`).join(', ')}>
        {segments.filter(s => s.value > 0).map(s => <span key={s.key} title={`${s.label}: ${money(s.value)} (${pct(s.value)})`} style={{ flexGrow: s.value, background: s.color }} />)}
      </div>
      <dl className="grid grid-cols-3 gap-3">
        {segments.map(s => <div key={s.key} className="min-w-0 border-t border-border pt-2"><dt className="flex items-center gap-1.5 text-xs text-muted-fg sm:text-sm"><i aria-hidden className="inline-block h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: s.color }} />{s.label}</dt><dd className="mt-0.5 break-words font-semibold text-fg sm:text-lg">{money(s.value)}</dd></div>)}
      </dl>
      {data.quoted > 0 && <p className="mt-3 flex items-center gap-2 text-sm text-muted-fg"><i aria-hidden className="inline-block h-2.5 w-4 shrink-0 rounded-[3px] border-[1.5px] border-dashed" style={{ borderColor: PRIMARY }} />{t.quotes.replace('{amount}', money(data.quoted))}</p>}
    </article>
    <article className="budget-overview__card">
      <h2 className="budget-overview__title">{t.trend}</h2>
      <p className="budget-overview__hint">{t.trendHint}</p>
      <Trend data={data} locale={locale} money={money} t={t} />
    </article>
    {data.categories.length > 0 && <article className="budget-overview__card">
      <h2 className="budget-overview__title">{t.byCategory}</h2>
      <p className="budget-overview__hint">{t.byCategoryHint}</p>
      <ul className="mt-3 grid gap-3">
        {[...data.categories].sort((a, b) => b.approved - a.approved || b.quoted - a.quoted).map(c => <li key={c.key} className="budget-overview__cat">
          <span className="min-w-0 break-words text-sm font-medium text-fg">{c.label}</span>
          <span className="budget-overview__track" aria-hidden><span style={{ width: `${(c.approved / catMax) * 100}%`, background: TINT }} /><span style={{ width: `${(Math.min(c.paid, catMax) / catMax) * 100}%`, background: PRIMARY }} /></span>
          <span className="text-right text-xs text-muted-fg sm:text-sm">{c.approved > 0 || c.paid > 0 ? <><b className="font-semibold text-fg">{money(c.approved)}</b> · {t.paidShort} {money(c.paid)}{c.quoted > 0 && ` · ${t.quotesShort} ${money(c.quoted)}`}</> : `${t.quotesShort} ${money(c.quoted)}`}</span>
        </li>)}
      </ul>
    </article>}
  </div>;
}

function Trend({ data, locale, money, t }: { data: BudgetOverviewData; locale: string; money: (n: number) => string; t: Copy }) {
  const rows = monthlyPaid(data.payments);
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0), [hover, setHover] = useState<number | null>(null);
  useEffect(() => {
    const node = box.current; if (!node) return;
    const observer = new ResizeObserver(entries => setWidth(Math.round(entries[0].contentRect.width)));
    observer.observe(node); return () => observer.disconnect();
  }, []);
  if (!rows.length) return <p className="mt-3 rounded-xl border border-dashed border-border p-4 text-sm text-muted-fg">{t.noPayments}</p>;
  // One point per month, starting from zero the month before the first payment.
  const [fy, fm] = rows[0].month.split('-').map(Number);
  const start = fm === 1 ? `${fy - 1}-12` : `${fy}-${String(fm - 1).padStart(2, '0')}`;
  const points = [{ month: start, total: 0 }, ...rows];
  const monthName = (key: string, long = false) => new Intl.DateTimeFormat(locale, { month: long ? 'long' : 'short', ...(long ? { year: 'numeric' } : {}) }).format(new Date(Number(key.slice(0, 4)), Number(key.slice(5)) - 1, 1));
  const H = width < 480 ? 190 : 230, L = width < 480 ? 58 : 72, R = 12, T = 14, B = 26;
  const max = Math.max(data.budget, data.approved, points[points.length - 1].total) * 1.08 || 1;
  const x = (i: number) => L + ((width - L - R) * i) / Math.max(1, points.length - 1);
  const y = (v: number) => T + (H - T - B) * (1 - v / max);
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.total).toFixed(1)}`).join('');
  const every = Math.max(1, Math.ceil(points.length / Math.max(2, Math.floor((width - L) / 64))));
  const refs = [{ v: data.budget, label: t.budget, dash: '5 4', color: 'var(--text-muted, #6b645c)' }, { v: data.approved, label: t.approved, dash: '', color: TINT }].filter(r => r.v > 0);
  const lastY = y(points[points.length - 1].total);
  return <div className="mt-2">
    <div className="mb-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-fg sm:text-sm">
      <span className="inline-flex items-center gap-1.5"><i aria-hidden className="inline-block h-[3px] w-4 rounded" style={{ background: PRIMARY }} />{t.paid}</span>
      {data.approved > 0 && <span className="inline-flex items-center gap-1.5"><i aria-hidden className="inline-block h-[3px] w-4 rounded" style={{ background: TINT }} />{t.approved}</span>}
      {data.budget > 0 && <span className="inline-flex items-center gap-1.5"><i aria-hidden className="inline-block h-[3px] w-4 rounded" style={{ background: 'repeating-linear-gradient(90deg, var(--text-muted, #6b645c) 0 4px, transparent 4px 7px)' }} />{t.budget}</span>}
    </div>
    <div ref={box} className="relative" onMouseLeave={() => setHover(null)}>
      {width > 0 && <svg width={width} height={H} viewBox={`0 0 ${width} ${H}`} className="block overflow-visible" role="img" aria-label={`${t.trend}: ${t.paid} ${money(points[points.length - 1].total)}${data.approved > 0 ? `, ${t.approved} ${money(data.approved)}` : ''}${data.budget > 0 ? `, ${t.budget} ${money(data.budget)}` : ''}`}>
        <line x1={L} x2={width - R} y1={y(0)} y2={y(0)} stroke="var(--border-soft, #e7e0d8)" />
        {refs.map(r => <g key={r.label}><line x1={L} x2={width - R} y1={y(r.v)} y2={y(r.v)} stroke={r.color} strokeWidth={1.5} strokeDasharray={r.dash || undefined} /><text x={L - 8} y={y(r.v) + 4} textAnchor="end" className="fill-[var(--text-muted)] text-[11px] sm:text-xs">{money(r.v)}</text></g>)}
        <text x={L - 8} y={y(0) + 4} textAnchor="end" className="fill-[var(--text-muted)] text-[11px] sm:text-xs">0</text>
        {points.map((p, i) => i % every === 0 || i === points.length - 1 ? <text key={p.month} x={x(i)} y={H - 6} textAnchor={i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle'} className="fill-[var(--text-muted)] text-[11px] sm:text-xs">{monthName(p.month)}</text> : null)}
        <path d={`${line}L${x(points.length - 1)},${y(0)}L${x(0)},${y(0)}Z`} fill={`color-mix(in srgb, ${PRIMARY} 12%, transparent)`} />
        <path d={line} fill="none" stroke={PRIMARY} strokeWidth={2} strokeLinejoin="round" />
        <circle cx={x(points.length - 1)} cy={lastY} r={4} fill={PRIMARY} stroke="var(--surface-primary, #fff)" strokeWidth={2} />
        <text x={x(points.length - 1) - 8} y={lastY < T + 30 ? lastY + 20 : lastY - 10} textAnchor="end" className="fill-[var(--text-primary)] text-xs font-semibold">{money(points[points.length - 1].total)}</text>
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} stroke="var(--text-primary, #1d1b19)" strokeOpacity={0.25} />}
        {points.map((p, i) => <rect key={p.month} x={x(i) - (width - L - R) / Math.max(2, points.length - 1) / 2} y={0} width={(width - L - R) / Math.max(2, points.length - 1)} height={H} fill="transparent" onMouseEnter={() => setHover(i)} />)}
      </svg>}
      {hover !== null && width > 0 && <div className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-[var(--text-primary,#1d1b19)] px-2.5 py-1.5 text-xs leading-snug text-[var(--surface-primary,#fff)]" style={{ left: Math.min(Math.max(x(hover), 70), width - 70), top: y(points[hover].total) - 8 }}><b className="capitalize">{monthName(points[hover].month, true)}</b><br />{t.paid} {money(points[hover].total)}</div>}
    </div>
    <table className="sr-only"><caption>{t.table}</caption><thead><tr><th>{t.month}</th><th>{t.paid}</th></tr></thead><tbody>{rows.map(r => <tr key={r.month}><td>{monthName(r.month, true)}</td><td>{money(r.total)}</td></tr>)}</tbody></table>
  </div>;
}
