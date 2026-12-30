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
import { parseRegistrationPayload } from "@/lib/eventRegistrations";

const token = "a".repeat(43);
const eventId = "15000000-0000-4000-8000-000000000002";
const ctx = (value = token) => ({ params: Promise.resolve({ token: value }) });
const headers = { get: () => "198.51.100.10" };
const getReq = () => ({ headers } as unknown as NextRequest);
const postReq = (body: unknown) => ({ headers, json: async () => body } as unknown as NextRequest);
const registration = { name: "Pro Loco", kind: "group", people: 12, days: ["d2"], contact: "333", note: "" };
const plan = { version: 1, eventType: "food-festival", role: "organizer", scenario: "undecided", celebrantName: "Sagra del pane", age: null, eventDate: "2030-08-14", startTime: "18:00", venue: "Piazza", address: "", replyBy: null, replyContact: "Ufficio 333", theme: "", privateNotes: "SEGRETO", programme: [], completed: {},
  details: { days: [{ id: "d1", date: "2030-08-14", open: "18:00", close: "", note: "NOTA" }, { id: "d2", date: "2030-08-15", open: "", close: "", note: "" }], volunteers: [{ id: "v", name: "VOLONTARIO", contact: "TEL", task: "bar", days: ["d1"], confirmed: true }] } };

describe("public registration route", () => {
  const env = process.env;
  beforeEach(() => {
    jest.clearAllMocks();
    process.env = { ...env, CELEBRATION_PREVIEW: "1", VERCEL_ENV: "preview" };
    tables.event_registration_links = { data: { event_id: eventId, enabled: true }, error: null };
    tables.events = { data: { id: eventId, name: "Sagra", event_type: "food-festival", event_date: "2030-08-14" }, error: null };
    tables.celebration_party_plans = { data: { plan }, error: null };
    mockRpc.mockResolvedValue({ data: { id: "r1", code: "ABC234", people: 12, days: ["d2"] }, error: null });
  });
  afterAll(() => { process.env = env; });

  it("is off in Production unless switched on", async () => {
    process.env = { ...env, CELEBRATION_PREVIEW: "1", VERCEL_ENV: "production" };
    expect((await GET(getReq(), ctx())).status).toBe(404);
    process.env = { ...env, EVENT_REGISTRATIONS_PUBLIC: "1", VERCEL_ENV: "production" };
    expect((await GET(getReq(), ctx())).status).toBe(200);
  });

  it("shows the public details and days, never notes, volunteers or private notes", async () => {
    const response = await GET(getReq(), ctx());
    const body = await response.json();
    expect(body.event.days).toEqual([{ id: "d1", date: "2030-08-14", open: "18:00", close: "" }, { id: "d2", date: "2030-08-15", open: "", close: "" }]);
    expect(JSON.stringify(body)).not.toMatch(/SEGRETO|VOLONTARIO|TEL|NOTA/);
  });

  it("closes for disabled links, bad tokens and events without registrations", async () => {
    expect((await GET(getReq(), ctx("short"))).status).toBe(404);
    tables.event_registration_links = { data: { event_id: eventId, enabled: false }, error: null };
    expect((await GET(getReq(), ctx())).status).toBe(404);
    tables.event_registration_links = { data: { event_id: eventId, enabled: true }, error: null };
    tables.events = { data: { id: eventId, name: "Festa", event_type: "birthday", event_date: null }, error: null };
    expect((await GET(getReq(), ctx())).status).toBe(404);
  });

  it("sends a valid sign-up to the database and returns the code", async () => {
    const response = await POST(postReq({ registration }), ctx());
    expect(response.status).toBe(200);
    expect((await response.json()).registration.code).toBe("ABC234");
    expect(mockRpc).toHaveBeenCalledWith("submit_event_registration", { p_token: token, p_payload: registration });
  });

  it("refuses malformed sign-ups before the database and maps database errors", async () => {
    for (const bad of [{ ...registration, people: 0 }, { ...registration, kind: "vip" }, { ...registration, days: ["d1", "d1"] }, { ...registration, paid: true }, { ...registration, name: " " }])
      expect((await POST(postReq({ registration: bad }), ctx())).status).toBe(400);
    expect(mockRpc).not.toHaveBeenCalled();
    mockRpc.mockResolvedValueOnce({ data: null, error: { message: "REGISTRATION_LIMIT_REACHED" } });
    expect((await POST(postReq({ registration }), ctx())).status).toBe(409);
    mockRpc.mockResolvedValueOnce({ data: null, error: { message: "REGISTRATION_CLOSED" } });
    expect((await POST(postReq({ registration }), ctx())).status).toBe(404);
  });

  it("trims the payload", () => {
    expect(parseRegistrationPayload({ ...registration, name: "  Ada ", contact: " 333 " })).toMatchObject({ name: "Ada", contact: "333" });
  });
});
