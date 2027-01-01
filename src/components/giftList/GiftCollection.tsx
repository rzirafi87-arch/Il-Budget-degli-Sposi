"use client";

import { formatCurrency } from "@/lib/locale";
import { useTranslations } from "next-intl";
import { useState } from "react";

export type GiftContribution = { id: string; giftId: string; name: string; amount: number; paid: boolean };

/** Shares handed over, shares only promised, and what is still missing for the gift's estimated price. */
export function collectionTotals(contributions: readonly Pick<GiftContribution, "amount" | "paid">[], target: number | null | undefined) {
  const cents = (n: number) => Math.round(n * 100);
  const paid = contributions.filter((c) => c.paid).reduce((n, c) => n + cents(c.amount), 0);
  const promised = contributions.filter((c) => !c.paid).reduce((n, c) => n + cents(c.amount), 0);
  const missing = typeof target === "number" && target > 0 ? Math.max(0, cents(target) - paid - promised) : null;
  return { paid: paid / 100, promised: promised / 100, missing: missing === null ? null : missing / 100 };
}

type Props = {
  giftId: string;
  giftName: string;
  target: number | null | undefined;
  contributions: GiftContribution[];
  onAdd: (giftId: string, name: string, amount: number) => Promise<boolean>;
  onUpdate: (id: string, patch: Partial<Pick<GiftContribution, "paid">>) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
};

/** Collection (colletta) on one gift of the list: informational shares, no money moves through the app. */
export default function GiftCollection({ giftId, giftName, target, contributions, onAdd, onUpdate, onRemove }: Props) {
  const t = useTranslations("milestone9.giftList.collection");
  const [open, setOpen] = useState(contributions.length > 0);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const totals = collectionTotals(contributions, target);
  const value = Math.round(Number(amount) * 100) / 100;
  const valid = !!name.trim() && Number.isFinite(value) && value > 0;
  const id = `collection-${giftId}`;

  const add = async () => {
    if (!valid || busy) return;
    setBusy(true);
    try {
      if (await onAdd(giftId, name.trim(), value)) { setName(""); setAmount(""); }
    } finally { setBusy(false); }
  };

  return (
    <div className="mt-3 w-full rounded-lg border border-gray-200 bg-white p-3">
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className="min-h-11 text-left text-sm font-semibold underline">
        {t("title")}{contributions.length > 0 && ` · ${t("people", { count: contributions.length })}`}
      </button>
      {open && (
        <div id={id} className="mt-2 grid gap-3">
          <p className="text-sm text-gray-600">{t("hint")}</p>
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <div className="rounded border p-2"><dt className="text-xs text-gray-600">{t("collected")}</dt><dd className="font-semibold">{formatCurrency(totals.paid)}</dd></div>
            <div className="rounded border p-2"><dt className="text-xs text-gray-600">{t("promised")}</dt><dd className="font-semibold">{formatCurrency(totals.promised)}</dd></div>
            {totals.missing !== null && <div className="rounded border p-2"><dt className="text-xs text-gray-600">{t("missing")}</dt><dd className="font-semibold">{formatCurrency(totals.missing)}</dd></div>}
          </dl>
          {totals.missing === null && <p className="text-xs text-gray-600">{t("noTarget")}</p>}
          {contributions.length > 0 && (
            <ul className="grid gap-2">
              {contributions.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded border p-2 text-sm">
                  <span className="font-medium">{c.name} · {formatCurrency(c.amount)}</span>
                  <span className="flex flex-wrap items-center gap-2">
                    <label className="flex min-h-11 items-center gap-2">
                      <input type="checkbox" checked={c.paid} onChange={(e) => void onUpdate(c.id, { paid: e.target.checked })} aria-label={`${t("paid")}: ${c.name}`} />
                      {t("paid")}
                    </label>
                    <button type="button" onClick={() => void onRemove(c.id)} className="min-h-11 rounded border border-red-200 px-3 text-red-700 hover:bg-red-50" aria-label={`${t("remove")}: ${c.name}`}>{t("remove")}</button>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div className="grid gap-2 sm:grid-cols-[1fr_10rem_auto] sm:items-end">
            <label className="grid gap-1 text-sm">{t("name")}
              <input className="min-h-11 rounded border px-3" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className="grid gap-1 text-sm">{t("amount")}
              <input className="min-h-11 rounded border px-3" type="number" inputMode="decimal" min="0.01" max="99999999.99" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </label>
            <button type="button" onClick={() => void add()} disabled={!valid || busy || contributions.length >= 100} className="min-h-11 rounded-lg bg-[#A3B59D] px-4 text-white hover:bg-[#8a9d84] disabled:opacity-50" aria-label={`${t("add")}: ${giftName}`}>{t("add")}</button>
          </div>
        </div>
      )}
    </div>
  );
}
