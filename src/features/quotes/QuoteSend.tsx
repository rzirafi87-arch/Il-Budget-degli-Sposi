'use client';
import { useState } from 'react';
import type { QuoteCopy } from './copy';
import { quoteLinks, type QuoteFields, type QuoteTarget } from './text';

/** Buttons that open the organiser's own e-mail / WhatsApp with the request already written. */
export default function QuoteSend({ t, request, target, locale, onSent }: { t: QuoteCopy; request: QuoteFields; target: QuoteTarget; locale: string; onSent?: () => void }) {
  const [copied, setCopied] = useState(false);
  const links = quoteLinks(t, request, target, locale);
  const sent = () => onSent?.();
  const hasContact = Boolean(links.email || links.whatsapp || links.call);
  return <div className="space-y-2">
    {target?.onApp && <p className="text-sm">{t.onApp}</p>}
    {!hasContact && !target?.onApp && <p className="text-sm">{t.noContacts}</p>}
    <div className="flex flex-wrap gap-2">
      {links.email && <a className="app-button app-button--primary" href={links.email} onClick={sent}>{t.sendEmail}</a>}
      {links.whatsapp && <a className="app-button app-button--primary" href={links.whatsapp} target="_blank" rel="noopener noreferrer" onClick={sent}>{t.sendWhatsapp}</a>}
      {links.call && <a className="app-button app-button--outline" href={links.call}>{t.call}</a>}
      <button type="button" className="app-button app-button--outline" onClick={() => { void navigator.clipboard?.writeText(links.text).then(() => setCopied(true)); }}>{copied ? t.copied : t.copy}</button>
      {!hasContact && <a className="app-button app-button--outline" href={links.search} target="_blank" rel="noopener noreferrer">{t.searchOnline}</a>}
    </div>
  </div>;
}
