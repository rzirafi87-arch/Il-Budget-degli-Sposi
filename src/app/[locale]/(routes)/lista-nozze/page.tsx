"use client";

import PageInfoNote from "@/components/PageInfoNote";
import GiftCollection, { type GiftContribution } from "@/components/giftList/GiftCollection";
import { normalizeEventType } from "@/lib/eventTypeCapabilities";
import { formatCurrency } from "@/lib/locale";
import { canonicalGiftType, GIFT_TYPES } from "@/lib/giftTypes";
import { getBrowserClient } from "@/lib/supabaseBrowser";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";

type GiftItem = {
  id?: string;
  type: string;
  name: string;
  description?: string;
  price?: number | null;
  url?: string;
  priority?: "high" | "medium" | "low";
  status?: "wanted" | "received" | "archived";
  notes?: string;
};

/** Events that plan gifts on this page; the other parties keep their list and collection in their own page. */
const GIFT_LIST_EVENTS = new Set(["wedding", "baptism", "eighteenth"]);

export default function ListaNozzePage() {
  const locale = useLocale();
  const t = useTranslations("milestone9.giftList");
  const supabase = getBrowserClient();
  const [eventType, setEventType] = useState(() => normalizeEventType(typeof window !== "undefined" ? localStorage.getItem("eventType") : null));
  const isWedding = eventType === "wedding";
  const enabled = GIFT_LIST_EVENTS.has(eventType);
  const defaultType = isWedding ? "honeymoon" : "other";
  const [contributions, setContributions] = useState<GiftContribution[]>([]);
  const [items, setItems] = useState<GiftItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [newItem, setNewItem] = useState<GiftItem>({
    type: defaultType,
    name: "",
    description: "",
    price: undefined,
    url: "",
    priority: "medium",
    status: "wanted",
    notes: "",
  });

  async function bearer() {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) throw new Error("AUTHENTICATION_REQUIRED");
    return token;
  }

  async function loadItems() {
    setLoading(true);
    setMessage(null);
    try {
      const token = await bearer();
      const res = await fetch("/api/my/gift-list", {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "GIFT_LIST_READ_FAILED");
      setItems(json.items || []);
      if (typeof json.eventType === "string") {
        const type = normalizeEventType(json.eventType);
        setEventType(type);
        setNewItem((current) => current.name || editingId ? current : { ...current, type: type === "wedding" ? "honeymoon" : "other" });
      }
      const shares = await fetch("/api/my/gift-list/contributions", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      if (shares.ok) setContributions((await shares.json()).contributions || []);
    } catch {
      setMessage(t("operationError"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadItems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const saveItem = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const token = await bearer();
      const res = await fetch("/api/my/gift-list", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        // Send editable fields only, and keep the canonical amount alias in
        // sync with the price input instead of echoing stale GET-only fields.
        body: JSON.stringify({
          id: editingId || undefined, type: newItem.type, name: newItem.name,
          description: newItem.description, price: newItem.price,
          targetAmount: newItem.price ?? null, url: newItem.url,
          priority: newItem.priority, status: newItem.status, notes: newItem.notes,
        }),
      });
      if (!res.ok) {
        const j = await res.json();
        setMessage(`${j.error || t("errors.generic")}`);
      } else {
        const j = await res.json();
        setItems((prev) => editingId
          ? prev.map((item) => item.id === editingId ? j.item : item)
          : [j.item, ...prev]);
        setMessage(t(editingId ? "updated" : "added"));
        setEditingId(null);
        setNewItem({
          type: defaultType, name: "", description: "", price: undefined, url: "",
          priority: "medium", status: "wanted", notes: "",
        });
        setTimeout(() => setMessage(null), 2500);
      }
    } catch {
      setMessage(t("errors.network"));
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (item: GiftItem) => {
    setEditingId(item.id || null);
    setNewItem({ ...item, type: canonicalGiftType(item.type) ?? item.type, price: item.price ?? undefined });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setNewItem({ type: defaultType, name: "", description: "", price: undefined, url: "", priority: "medium", status: "wanted", notes: "" });
  };

  const deleteItem = async (id: string) => {
    if (!window.confirm(t("confirmDelete"))) return;
    setMessage(null);
    try {
      const token = await bearer();
      const res = await fetch(`/api/my/gift-list?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "GIFT_LIST_DELETE_FAILED");
      setItems((current) => current.filter((item) => item.id !== id));
      setContributions((current) => current.filter((c) => c.giftId !== id));
      if (editingId === id) cancelEdit();
      setMessage(t("deleted"));
    } catch {
      setMessage(t("operationError"));
    }
  };

  const addContribution = async (giftId: string, name: string, amount: number) => {
    setMessage(null);
    try {
      const res = await fetch("/api/my/gift-list/contributions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${await bearer()}` },
        body: JSON.stringify({ giftId, name, amount }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setContributions((current) => [...current, json.contribution]);
      return true;
    } catch {
      setMessage(t("operationError"));
      return false;
    }
  };

  const updateContribution = async (id: string, patch: Partial<Pick<GiftContribution, "paid">>) => {
    setMessage(null);
    try {
      const res = await fetch("/api/my/gift-list/contributions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${await bearer()}` },
        body: JSON.stringify({ id, ...patch }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setContributions((current) => current.map((c) => c.id === id ? json.contribution : c));
    } catch {
      setMessage(t("operationError"));
    }
  };

  const removeContribution = async (id: string) => {
    setMessage(null);
    try {
      const res = await fetch(`/api/my/gift-list/contributions?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${await bearer()}` },
      });
      if (!res.ok) throw new Error((await res.json()).error);
      setContributions((current) => current.filter((c) => c.id !== id));
    } catch {
      setMessage(t("operationError"));
    }
  };

  return (
    <section className="pt-6">
      <div className="mb-2 flex flex-col items-start justify-between gap-3 sm:flex-row">
        <h2 className="font-serif text-3xl">{isWedding ? t("title") : t("titleOther")}</h2>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto sm:justify-end">
          {isWedding && (
            <Link href={`/${locale}/entrate`} className="inline-flex items-center gap-2 px-4 py-2 rounded-full border text-sm bg-white border-gray-300 hover:bg-gray-50">{t("income")}</Link>
          )}
          <Link href={`/${locale}/dashboard`} className="inline-flex items-center gap-2 px-4 py-2 rounded-full border text-sm bg-white border-gray-300 hover:bg-gray-50">{t("dashboard")}</Link>
        </div>
      </div>

      {!enabled && (
        <div className="p-5 rounded-2xl border-2 border-yellow-300 bg-yellow-50 mb-6">
          <p className="text-gray-900">
            {t("otherParties")}
          </p>
        </div>
      )}

      {enabled && (
      <PageInfoNote
        icon="🎁"
        title={isWedding ? t("info.title") : t("info.titleOther")}
        description={t("info.description")}
        tips={[...(isWedding ? [t("info.tips.honeymoon")] : []), t("info.tips.collection"), t("info.tips.cash"), t("info.tips.links"), t("info.tips.purchased"), t("info.tips.priority")]}
        eventTypeSpecific={{
          wedding: t("info.events.wedding"), baptism: t("info.events.baptism"), eighteenth: t("info.events.eighteenth"), birthday: t("info.events.birthday"), graduation: t("info.events.graduation")
        }}
  />)}

      {message && (
        <div className="my-4 p-3 rounded-lg bg-blue-50 border border-blue-200 text-sm">{message}</div>
      )}

      {enabled && (
      <div className="mb-6 p-5 rounded-2xl border border-gray-200 bg-white/70 shadow-sm">
        <h3 className="font-semibold mb-3">{t(editingId ? "editGift" : "addGift")}</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label htmlFor="gift-type" className="block text-sm font-medium mb-1">{t("fields.type")}</label>
            <select
              id="gift-type"
              className="border rounded px-3 py-2 w-full"
              value={newItem.type}
              onChange={(e) => setNewItem({ ...newItem, type: e.target.value })}
            >
              {GIFT_TYPES.filter((key) => isWedding || key !== "honeymoon" || newItem.type === key).map((key) => (
                <option key={key} value={key}>{t(`types.${key}`)}</option>
              ))}
              {!canonicalGiftType(newItem.type) && <option value={newItem.type}>{newItem.type}</option>}
            </select>
          </div>
          <div>
            <label htmlFor="gift-name" className="block text-sm font-medium mb-1">{t("fields.name")}</label>
            <input
              id="gift-name"
              className="border rounded px-3 py-2 w-full"
              value={newItem.name}
              onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
              placeholder={t("fields.namePlaceholder")}
            />
          </div>
          <div>
            <label htmlFor="gift-price" className="block text-sm font-medium mb-1">{t("fields.price")}</label>
            <input
              id="gift-price"
              type="number"
              className="border rounded px-3 py-2 w-full"
              value={newItem.price ?? ""}
              onChange={(e) => setNewItem({ ...newItem, price: e.target.value === "" ? undefined : Number(e.target.value) })}
            />
          </div>
          <div className="md:col-span-3">
            <label htmlFor="gift-url" className="block text-sm font-medium mb-1">Link</label>
            <input
              id="gift-url"
              className="border rounded px-3 py-2 w-full"
              value={newItem.url}
              onChange={(e) => setNewItem({ ...newItem, url: e.target.value })}
              placeholder="https://..."
            />
          </div>
          <div className="md:col-span-3">
            <label htmlFor="gift-description" className="block text-sm font-medium mb-1">{t("fields.description")}</label>
            <textarea
              id="gift-description"
              className="border rounded px-3 py-2 w-full"
              rows={2}
              value={newItem.description}
              onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
            />
          </div>
          <div>
            <label htmlFor="gift-priority" className="block text-sm font-medium mb-1">{t("fields.priority")}</label>
            <select
              id="gift-priority"
              className="border rounded px-3 py-2 w-full"
              value={newItem.priority}
              onChange={(e) => setNewItem({ ...newItem, priority: e.target.value as GiftItem["priority"] })}
            >
              <option value="high">{t("priorities.high")}</option>
              <option value="medium">{t("priorities.medium")}</option>
              <option value="low">{t("priorities.low")}</option>
            </select>
          </div>
          <div>
            <label htmlFor="gift-status" className="block text-sm font-medium mb-1">{t("fields.status")}</label>
            <select
              id="gift-status"
              className="border rounded px-3 py-2 w-full"
              value={newItem.status}
              onChange={(e) => setNewItem({ ...newItem, status: e.target.value as GiftItem["status"] })}
            >
              <option value="wanted">{t("statuses.wanted")}</option>
              <option value="received">{t("statuses.received")}</option>
              <option value="archived">{t("statuses.archived")}</option>
            </select>
          </div>
          <div className="md:col-span-3">
            <label htmlFor="gift-notes" className="block text-sm font-medium mb-1">{t("fields.notes")}</label>
            <input
              id="gift-notes"
              className="border rounded px-3 py-2 w-full"
              value={newItem.notes}
              onChange={(e) => setNewItem({ ...newItem, notes: e.target.value })}
              placeholder={t("fields.notesPlaceholder")}
            />
          </div>
        </div>
        <div className="mt-4">
          <button
            onClick={saveItem}
            disabled={saving || !newItem.name.trim()}
            className="bg-[#A3B59D] text-white rounded-lg px-6 py-2 hover:bg-[#8a9d84] disabled:opacity-50"
          >
            {saving ? t("saving") : t(editingId ? "saveChanges" : "add")}
          </button>
          {editingId && (
            <button type="button" onClick={cancelEdit} className="ml-2 rounded-lg border px-6 py-2 hover:bg-gray-50">
              {t("cancel")}
            </button>
          )}
        </div>
  </div>
  )}

      {enabled && (loading ? (
        <div className="text-gray-500">{t("loading")}</div>
      ) : items.length === 0 ? (
        <div className="p-8 text-center text-gray-500 rounded-xl border bg-white/70">{t("empty")}</div>
      ) : (
        <div className="grid gap-4">
          {items.map((it) => (
            <div data-testid={it.id ? `gift-item-${it.id}` : undefined} key={it.id || it.name + it.type} className="rounded-xl border bg-white/70 p-4 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3">
              <div>
                <div className="font-semibold">{it.name}</div>
                <div className="text-sm text-gray-600">{canonicalGiftType(it.type) ? t(`types.${canonicalGiftType(it.type)}`) : it.type} · {t(`priorities.${it.priority}`)}</div>
                {it.description && (
                  <div className="text-sm text-gray-700 mt-1">{it.description}</div>
                )}
                {it.url && (
                  <a className="text-sm text-blue-600 underline" href={it.url} target="_blank" rel="noreferrer">Link</a>
                )}
              </div>
              <div className="flex flex-col items-start gap-2 sm:items-end">
                {typeof it.price === "number" && (
                  <div className="font-bold">{formatCurrency(it.price)}</div>
                )}
                <div className="text-xs text-gray-500">{t(`statuses.${it.status}`)}</div>
                {it.id && (
                  <div className="flex gap-2">
                    <button type="button" onClick={() => startEdit(it)} className="rounded border px-3 py-1 text-sm hover:bg-gray-50">{t("edit")}</button>
                    <button type="button" onClick={() => void deleteItem(it.id!)} className="rounded border border-red-200 px-3 py-1 text-sm text-red-700 hover:bg-red-50">{t("delete")}</button>
                  </div>
                )}
              </div>
              {it.id && (
                  <GiftCollection
                    giftId={it.id}
                    giftName={it.name}
                    target={it.price}
                    contributions={contributions.filter((c) => c.giftId === it.id)}
                    onAdd={addContribution}
                    onUpdate={updateContribution}
                    onRemove={removeContribution}
                  />
                )}
            </div>
          ))}
        </div>
      ))}
    </section>
  );
}
