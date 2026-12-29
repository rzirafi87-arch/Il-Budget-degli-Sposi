/** @jest-environment node */
const mockRpc = jest.fn();
const tables: Record<string, { data: unknown; error: unknown }> = {};

jest.mock("next/server", () => ({
  NextResponse: { json: (body: unknown, init?: { status?: number }) => ({ json: async () => body, status: init?.status ?? 200 }) },
}));

jest.mock("@/lib/supabaseServer", () => ({
  getServiceClient: () => ({
    from: (table: string) => {
      const builder = { select: () => builder, eq: () => builder, maybeSingle: async () => tables[table] };
      return builder;
    },
    rpc: mockRpc,
  }),
}));

import type { NextRequest } from "next/server";
import { GET, POST } from "./route";
import { editHash, parseRsvpPayload } from "@/lib/eventRsvp";

const token = "a".repeat(43);
const eventId = "15000000-0000-4000-8000-000000000001";
const key = "f".repeat(64);
const ctx = (value = token) => ({ params: Promise.resolve({ token: value }) });
const headers = { get: () => "198.51.100.9" };
const getReq = () => ({ headers } as unknown as NextRequest);
const postReq = (body: unknown) => ({ headers, json: async () => body } as unknown as NextRequest);
const reply = { name: "Ada", attending: true, adults: 2, children: 1, dietary: "", message: "Evviva" };
const plan = { version: 1, eventType: "birthday", role: "organizer", scenario: "home", celebrantName: "Ada", age: null, eventDate: "2027-05-01", startTime: "18:00", venue: "Casa", address: "Via Roma 1, Roma", replyBy: "2027-04-20", replyContact: "Luca 333", theme: "Bianco", privateNotes: "SEGRETO", programme: [{ id: "p1", title: "Torta", at: "2027-05-01T21:00" }], completed: {} };

describe("guest event page route", () => {
  const env = process.env;
  beforeEach(() => {
    jest.clearAllMocks();
    process.env = { ...env, CELEBRATION_PREVIEW: "1", VERCEL_ENV: "preview" };
    tables.event_rsvp_links = { data: { event_id: eventId, enabled: true }, error: null };
    tables.events = { data: { id: eventId, name: "Festa di Ada", event_type: "birthday", event_date: "2027-05-01" }, error: null };
    tables.celebration_party_plans = { data: { plan }, error: null };
    mockRpc.mockResolvedValue({ data: { responseId: "r1", attending: true, adults: 2, children: 1 }, error: null });
  });
  afterAll(() => { process.env = env; });

  it("is off in Production unless switched on", async () => {
    process.env = { ...env, CELEBRATION_PREVIEW: "1", VERCEL_ENV: "production" };
    expect((await GET(getReq(), ctx())).status).toBe(404);
    process.env.EVENT_RSVP_PUBLIC = "1";
    expect((await GET(getReq(), ctx())).status).toBe(200);
  });

  it("shows public details and never the private notes", async () => {
    const response = await GET(getReq(), ctx());
    const body = await response.json();
    expect(body.event).toMatchObject({ celebrantName: "Ada", venue: "Casa", eventDate: "2027-05-01", programme: [{ title: "Torta", at: "2027-05-01T21:00" }], ceremony: false });
    expect(JSON.stringify(body)).not.toContain("SEGRETO");
  });

  it("keeps closed links, bad tokens and the secret proposal closed", async () => {
    expect((await GET(getReq(), ctx("short"))).status).toBe(404);
    tables.event_rsvp_links = { data: { event_id: eventId, enabled: false }, error: null };
    expect((await GET(getReq(), ctx())).status).toBe(404);
    tables.event_rsvp_links = { data: { event_id: eventId, enabled: true }, error: null };
    tables.events = { data: { id: eventId, name: "x", event_type: "proposal", event_date: null }, error: null };
    expect((await GET(getReq(), ctx())).status).toBe(404);
  });

  it("saves a reply with the hash of the device key only", async () => {
    const response = await POST(postReq({ responseId: null, editKey: key, reply }), ctx());
    expect(response.status).toBe(200);
    expect(mockRpc).toHaveBeenCalledWith("submit_event_rsvp", { p_token: token, p_response: null, p_edit_hash: editHash(key), p_payload: reply });
    expect(editHash(key)).not.toBe(key);
  });

  it("refuses malformed replies before the database", async () => {
    for (const body of [
      { responseId: null, editKey: "x", reply },
      { responseId: "nope", editKey: key, reply },
      { responseId: null, editKey: key, reply: { ...reply, adults: 0 } },
      { responseId: null, editKey: key, reply: { ...reply, iban: "IT00" } },
    ]) expect((await POST(postReq(body), ctx())).status).toBe(400);
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it("maps database refusals to clear errors", async () => {
    mockRpc.mockResolvedValueOnce({ data: null, error: { message: "RSVP_LIMIT_REACHED", code: "22023" } });
    expect((await POST(postReq({ responseId: null, editKey: key, reply }), ctx())).status).toBe(409);
    mockRpc.mockResolvedValueOnce({ data: null, error: { message: "RSVP_LINK_CLOSED", code: "22023" } });
    expect((await POST(postReq({ responseId: null, editKey: key, reply }), ctx())).status).toBe(404);
  });
});

describe("parseRsvpPayload", () => {
  it("accepts a decline with no people and a ceremony answer", () => {
    expect(parseRsvpPayload({ ...reply, attending: false, adults: 0, children: 0, ceremonyAttending: true })).toMatchObject({ attending: false, ceremonyAttending: true });
  });
  it("rejects declines that still bring people", () => {
    expect(parseRsvpPayload({ ...reply, attending: false, adults: 1 })).toBeNull();
  });
});
