import { whatsappNumber } from '@/lib/quoteRequests';
import { fill, type QuoteCopy } from './copy';

export type QuoteFields = {
  target_name: string;
  occasion: string;
  event_date: string | null;
  city: string;
  guests: number | null;
  budget: number | null;
  message: string;
  contact_name: string;
  contact_email: string;
  contact_phone: string;
};
export type QuoteTarget = { email: string | null; phone: string | null; website: string | null; onApp: boolean } | null;

export const formatEuro = (value: number, locale: string) =>
  new Intl.NumberFormat(locale === 'it' ? 'it-IT' : 'en-GB', { style: 'currency', currency: 'EUR', maximumFractionDigits: 2 }).format(value);
export const formatDay = (value: string, locale: string) =>
  new Intl.DateTimeFormat(locale === 'it' ? 'it-IT' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value.slice(0, 10)}T00:00:00Z`));

/** The text the organiser sends from their own e-mail or WhatsApp. */
export function quoteText(t: QuoteCopy, q: QuoteFields, locale: string) {
  const lines = [
    fill(t.textHello, { name: q.target_name }),
    '',
    q.message.trim(),
    '',
    q.occasion && fill(t.textOccasion, { value: q.occasion }),
    q.event_date && fill(t.textDate, { value: formatDay(q.event_date, locale) }),
    q.city && fill(t.textCity, { value: q.city }),
    q.guests && fill(t.textGuests, { value: q.guests }),
    q.budget !== null && q.budget > 0 && fill(t.textBudget, { value: formatEuro(q.budget, locale) }),
    '',
    t.textSign,
    [q.contact_name, q.contact_phone, q.contact_email].filter(Boolean).join(' · '),
    '',
    t.textVia,
  ];
  return lines.filter((line) => line !== false && line !== null && line !== undefined && line !== 0).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

export function quoteLinks(t: QuoteCopy, q: QuoteFields, target: QuoteTarget, locale: string) {
  const text = quoteText(t, q, locale);
  const subject = fill(t.subject, { occasion: q.occasion ? ` · ${q.occasion}` : '' });
  const wa = whatsappNumber(target?.phone);
  return {
    text,
    email: target?.email && /^[^\s@?&#,;]+@[^\s@?&#,;]+\.[^\s@?&#,;]+$/.test(target.email.trim()) ? `mailto:${target.email.trim()}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}` : null,
    whatsapp: wa ? `https://wa.me/${wa}?text=${encodeURIComponent(text)}` : null,
    call: target?.phone ? `tel:${target.phone.replace(/[^+0-9]/g, '')}` : null,
    search: `https://www.google.com/search?q=${encodeURIComponent([q.target_name, q.city].filter(Boolean).join(' '))}`,
  };
}
