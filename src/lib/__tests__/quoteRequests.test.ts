/** @jest-environment node */
import { parseQuoteReply, parseQuoteRequest, parseQuoteUpdate, quoteRequestsEnabled, whatsappNumber } from "@/lib/quoteRequests";
import { getQuoteCopy } from "@/features/quotes/copy";
import { quoteLinks, quoteText } from "@/features/quotes/text";

const id = "15000000-0000-4000-8000-000000000001";
const base = { targetKind: "supplier", targetId: id, message: "Vorrei un preventivo" };

describe("quote requests", () => {
  const env = process.env;
  afterEach(() => { process.env = env; });

  it("is off in Production unless QUOTE_REQUESTS_PUBLIC=1", () => {
    process.env = { ...env, CELEBRATION_PREVIEW: "1", VERCEL_ENV: "production" };
    expect(quoteRequestsEnabled()).toBe(false);
    process.env = { ...env, QUOTE_REQUESTS_PUBLIC: "1", VERCEL_ENV: "production" };
    expect(quoteRequestsEnabled()).toBe(true);
    process.env = { ...env, CELEBRATION_PREVIEW: "1", VERCEL_ENV: "preview", QUOTE_REQUESTS_PUBLIC: "" };
    expect(quoteRequestsEnabled()).toBe(true);
  });

  it("parses a request and normalises numbers and empty fields", () => {
    const parsed = parseQuoteRequest({ ...base, guests: "80", budget: "1200,5", eventDate: "2027-06-12", contactEmail: "a@b.it" });
    expect(parsed).toEqual({ ok: true, value: expect.objectContaining({ guests: 80, budget: 1200.5, eventDate: "2027-06-12", city: "", contactPhone: "" }) });
  });

  it("rejects bad input", () => {
    expect(parseQuoteRequest({ ...base, targetKind: "church" })).toMatchObject({ ok: false, error: "INVALID_TARGET" });
    expect(parseQuoteRequest({ ...base, targetId: "x" })).toMatchObject({ ok: false, error: "INVALID_TARGET" });
    expect(parseQuoteRequest({ ...base, message: "  " })).toMatchObject({ ok: false, error: "MESSAGE_REQUIRED" });
    expect(parseQuoteRequest({ ...base, guests: 2.5 })).toMatchObject({ ok: false, error: "INVALID_NUMBER" });
    expect(parseQuoteRequest({ ...base, eventDate: "12/06/2027" })).toMatchObject({ ok: false, error: "INVALID_DATE" });
    expect(parseQuoteRequest({ ...base, contactEmail: "nope" })).toMatchObject({ ok: false, error: "INVALID_EMAIL" });
    expect(parseQuoteRequest({ ...base, message: "x".repeat(2001) })).toMatchObject({ ok: false });
  });

  it("parses updates and replies", () => {
    expect(parseQuoteUpdate({ id, status: "answered", quotedAmount: "950" })).toEqual({ ok: true, value: { id, status: "answered", quotedAmount: 950 } });
    expect(parseQuoteUpdate({ id, status: "paid" })).toMatchObject({ ok: false });
    expect(parseQuoteUpdate({ id })).toMatchObject({ ok: false });
    expect(parseQuoteReply({ id, reply: "", quotedAmount: null })).toMatchObject({ ok: false, error: "REPLY_REQUIRED" });
    expect(parseQuoteReply({ id, reply: "", declined: true })).toMatchObject({ ok: true });
  });

  it("builds WhatsApp numbers", () => {
    expect(whatsappNumber("333 123 4567")).toBe("393331234567");
    expect(whatsappNumber("+39 06 1234567")).toBe("39061234567");
    expect(whatsappNumber("0039 333 1234567")).toBe("393331234567");
    expect(whatsappNumber("")).toBeNull();
    expect(whatsappNumber("12")).toBeNull();
  });

  it("writes the text and links the organiser sends", () => {
    const t = getQuoteCopy("it");
    const q = { target_name: "Pasticceria Rossi", occasion: "Compleanno di Ada", event_date: "2027-05-01", city: "Roma", guests: 40, budget: 300, message: "Torta per 40", contact_name: "Rocco", contact_email: "r@e.it", contact_phone: "" };
    const text = quoteText(t, q, "it");
    expect(text).toContain("Buongiorno Pasticceria Rossi,");
    expect(text).toContain("Invitati: circa 40");
    expect(text).toContain("1 maggio 2027");
    expect(text).not.toMatch(/\n{3,}/);
    const links = quoteLinks(t, q, { email: "info@rossi.it", phone: "333 1234567", website: null, onApp: false }, "it");
    expect(links.email).toMatch(/^mailto:info@rossi\.it\?subject=/);
    expect(links.whatsapp).toMatch(/^https:\/\/wa\.me\/393331234567\?text=/);
    const none = quoteLinks(t, q, null, "it");
    expect(none.email).toBeNull();
    expect(none.whatsapp).toBeNull();
    expect(none.search).toContain("Pasticceria%20Rossi%20Roma");
  });
});
