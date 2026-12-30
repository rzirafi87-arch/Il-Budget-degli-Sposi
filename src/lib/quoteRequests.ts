/**
 * Quote requests to suppliers and venues. The app saves the request; the organiser sends it from
 * their own e-mail, WhatsApp or phone. Nothing is sent by the app.
 */

/** On a Preview it follows the celebrations preview; on Production it stays off until QUOTE_REQUESTS_PUBLIC=1. */
export function quoteRequestsEnabled() {
  if (process.env.QUOTE_REQUESTS_PUBLIC === "1") return true;
  return process.env.CELEBRATION_PREVIEW === "1" && process.env.VERCEL_ENV !== "production";
}

export const QUOTE_STATUSES = ["saved", "sent", "answered", "declined", "chosen"] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];
export type QuoteTargetKind = "supplier" | "location";

export type QuoteRequestInput = {
  targetKind: QuoteTargetKind;
  targetId: string;
  occasion: string;
  eventDate: string | null;
  city: string;
  guests: number | null;
  budget: number | null;
  message: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
};

export type QuoteRequestUpdate = { id: string; status?: QuoteStatus; quotedAmount?: number | null; notes?: string };
export type QuoteReply = { id: string; reply: string; quotedAmount: number | null; declined: boolean };

export type QuoteRequestRow = {
  id: string;
  target_kind: QuoteTargetKind;
  supplier_id: string | null;
  location_id: string | null;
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
  status: QuoteStatus;
  quoted_amount: number | null;
  notes: string;
  supplier_reply: string;
  replied_at: string | null;
  created_at: string;
  updated_at: string;
};

export const QUOTE_COLUMNS =
  "id,target_kind,supplier_id,location_id,target_name,occasion,event_date,city,guests,budget,message,contact_name,contact_email,contact_phone,status,quoted_amount,notes,supplier_reply,replied_at,created_at,updated_at";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const isQuoteUuid = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

type Result<T> = { ok: true; value: T } | { ok: false; error: string };
const clean = (value: unknown, max: number, multiline = false): string | null => {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") return null;
  const text = multiline
    ? value.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").trim()
    : value.replace(/[\u0000-\u001f\u007f]/g, " ").trim();
  return text.length <= max ? text : null;
};
const amount = (value: unknown, min: number, max: number, integer = false): number | null | undefined => {
  if (value === undefined || value === null || value === "") return null;
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value.replace(",", ".")) : NaN;
  if (!Number.isFinite(n) || n < min || n > max || (integer && !Number.isInteger(n))) return undefined;
  return integer ? n : Math.round(n * 100) / 100;
};
const isDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function parseQuoteRequest(body: unknown): Result<QuoteRequestInput> {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { ok: false, error: "INVALID_REQUEST" };
  const b = body as Record<string, unknown>;
  if (b.targetKind !== "supplier" && b.targetKind !== "location") return { ok: false, error: "INVALID_TARGET" };
  if (!isQuoteUuid(b.targetId)) return { ok: false, error: "INVALID_TARGET" };
  const occasion = clean(b.occasion, 160), city = clean(b.city, 120), message = clean(b.message, 2000, true);
  const contactName = clean(b.contactName, 120), contactEmail = clean(b.contactEmail, 254), contactPhone = clean(b.contactPhone, 40);
  const eventDate = clean(b.eventDate, 10);
  const guests = amount(b.guests, 1, 5000, true), budget = amount(b.budget, 0, 10_000_000);
  if (occasion === null || city === null || contactName === null || contactEmail === null || contactPhone === null || eventDate === null) return { ok: false, error: "INVALID_REQUEST" };
  if (!message) return { ok: false, error: "MESSAGE_REQUIRED" };
  if (eventDate && !isDate(eventDate)) return { ok: false, error: "INVALID_DATE" };
  if (guests === undefined || budget === undefined) return { ok: false, error: "INVALID_NUMBER" };
  if (contactEmail && !EMAIL.test(contactEmail)) return { ok: false, error: "INVALID_EMAIL" };
  if (contactPhone && !/^[+0-9 ()./-]{5,40}$/.test(contactPhone)) return { ok: false, error: "INVALID_PHONE" };
  return { ok: true, value: { targetKind: b.targetKind, targetId: b.targetId, occasion, eventDate: eventDate || null, city, guests, budget, message, contactName, contactEmail, contactPhone } };
}

export function parseQuoteUpdate(body: unknown): Result<QuoteRequestUpdate> {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { ok: false, error: "INVALID_REQUEST" };
  const b = body as Record<string, unknown>;
  if (!isQuoteUuid(b.id)) return { ok: false, error: "INVALID_REQUEST" };
  const update: QuoteRequestUpdate = { id: b.id };
  if (b.status !== undefined) {
    if (typeof b.status !== "string" || !(QUOTE_STATUSES as readonly string[]).includes(b.status)) return { ok: false, error: "INVALID_STATUS" };
    update.status = b.status as QuoteStatus;
  }
  if (b.quotedAmount !== undefined) {
    const value = amount(b.quotedAmount, 0, 10_000_000);
    if (value === undefined) return { ok: false, error: "INVALID_NUMBER" };
    update.quotedAmount = value;
  }
  if (b.notes !== undefined) {
    const notes = clean(b.notes, 2000, true);
    if (notes === null) return { ok: false, error: "INVALID_REQUEST" };
    update.notes = notes;
  }
  if (update.status === undefined && update.quotedAmount === undefined && update.notes === undefined) return { ok: false, error: "INVALID_REQUEST" };
  return { ok: true, value: update };
}

export function parseQuoteReply(body: unknown): Result<QuoteReply> {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { ok: false, error: "INVALID_REQUEST" };
  const b = body as Record<string, unknown>;
  if (!isQuoteUuid(b.id)) return { ok: false, error: "INVALID_REQUEST" };
  const reply = clean(b.reply, 2000, true), quotedAmount = amount(b.quotedAmount, 0, 10_000_000);
  if (reply === null || quotedAmount === undefined) return { ok: false, error: "INVALID_REQUEST" };
  const declined = b.declined === true;
  if (!reply && quotedAmount === null && !declined) return { ok: false, error: "REPLY_REQUIRED" };
  return { ok: true, value: { id: b.id, reply, quotedAmount, declined } };
}

/** Phone number usable in a wa.me link: digits only, Italian numbers get the 39 prefix. */
export function whatsappNumber(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const trimmed = phone.trim();
  let digits = trimmed.replace(/\D/g, "");
  if (trimmed.startsWith("+")) return digits.length >= 8 ? digits : null;
  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (/^(3|0)\d{6,}$/.test(digits)) digits = `39${digits}`;
  return digits.length >= 8 && digits.length <= 15 ? digits : null;
}
