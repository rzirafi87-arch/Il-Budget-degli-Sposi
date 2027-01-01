/** @jest-environment node */
const calls: { table: string; op: string; args: unknown[] }[] = [];
const results: Record<string, { data: unknown; error: unknown }> = {};
const mockAccess = jest.fn();
const mockRpc = jest.fn();

jest.mock("next/server", () => ({
  NextResponse: { json: (body: unknown, init?: { status?: number }) => ({ json: async () => body, status: init?.status ?? 200 }) },
}));
jest.mock("@/lib/apiSecurity", () => ({
  requireEventAccess: (...args: unknown[]) => mockAccess(...args),
  apiSecurityErrorResponse: (_e: unknown, code: string) => ({ json: async () => ({ error: code }), status: 500 }),
}));
jest.mock("@/lib/supabaseServer", () => ({
  getServiceClient: () => ({
    rpc: mockRpc,
    from: (table: string) => {
      let op = "select";
      const builder: Record<string, unknown> = {};
      for (const name of ["select", "eq", "order", "limit", "update", "upsert"]) {
        builder[name] = (...args: unknown[]) => {
          if (["update", "upsert"].includes(name)) op = name;
          calls.push({ table, op: name, args });
          return builder;
        };
      }
      const done = (list = false) => Promise.resolve(results[`${table}:${op}${list ? ":list" : ""}`] ?? { data: list ? [] : null, error: null });
      builder.maybeSingle = () => done();
      builder.then = (resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) => done(true).then(resolve, reject);
      return builder;
    },
  }),
}));

import type { NextRequest } from "next/server";
import { GET, POST } from "./route";

const eventId = "15000000-0000-4000-8000-000000000001";
const responseId = "25000000-0000-4000-8000-000000000009";
const req = (body?: unknown, search = "") => ({ json: async () => body, nextUrl: { searchParams: new URLSearchParams(search) } } as unknown as NextRequest);
const row = (id: string, name: string, created: string, waitlisted: boolean, attending = true) => ({
  id, name, attending, ceremony_attending: null, adults: 1, children: 0, dietary: "", message: "", updated_at: created, created_at: created, waitlisted,
});

describe("organiser event page route: waiting list", () => {
  const env = process.env;
  beforeEach(() => {
    calls.length = 0;
    jest.clearAllMocks();
    for (const key of Object.keys(results)) delete results[key];
    process.env = { ...env, CELEBRATION_PREVIEW: "1", VERCEL_ENV: "preview" };
    mockAccess.mockResolvedValue({ userId: "u1", currentEvent: { eventId, eventType: "birthday" } });
    mockRpc.mockResolvedValue({ data: { waitlisted: false }, error: null });
    results["event_rsvp_links:select"] = { data: { token: "t".repeat(43), enabled: true, max_responses: 500, capacity: 2 }, error: null };
    results["event_rsvp_responses:select:list"] = { data: [
      row("r3", "Ciro", "2027-01-01T10:03:00Z", true),
      row("r2", "Bea", "2027-01-01T10:02:00Z", true),
      row("r1", "Ada", "2027-01-01T10:01:00Z", false),
    ], error: null };
  });
  afterAll(() => { process.env = env; });

  it("lists the waiting replies in arrival order with the seats", async () => {
    const body = await (await GET(req(undefined, `eventId=${eventId}`))).json();
    expect(body.link.capacity).toBe(2);
    const byName = Object.fromEntries(body.replies.map((r: { name: string; waitlisted: boolean; position: number | null }) => [r.name, [r.waitlisted, r.position]]));
    expect(byName).toEqual({ Ada: [false, null], Bea: [true, 1], Ciro: [true, 2] });
  });

  it("saves the seats and refuses nonsense", async () => {
    expect((await POST(req({ eventId, action: "capacity", capacity: 40 }))).status).toBe(200);
    expect(calls.find((c) => c.op === "update")?.args[0]).toMatchObject({ capacity: 40 });
    expect((await POST(req({ eventId, action: "capacity", capacity: null }))).status).toBe(200);
    for (const bad of [0, -3, 2.5, "40", 9999]) expect((await POST(req({ eventId, action: "capacity", capacity: bad }))).status).toBe(400);
  });

  it("lets a waiting guest in through the database function", async () => {
    expect((await POST(req({ eventId, action: "admit", responseId }))).status).toBe(200);
    expect(mockRpc).toHaveBeenCalledWith("admit_event_rsvp_waitlist", { p_event_id: eventId, p_response: responseId });
    expect((await POST(req({ eventId, action: "admit", responseId: "x" }))).status).toBe(400);
  });

  it("treats a guest already let in as done, not as an error", async () => {
    mockRpc.mockResolvedValue({ data: null, error: { message: "RSVP_NOT_WAITING" } });
    expect((await POST(req({ eventId, action: "admit", responseId }))).status).toBe(200);
  });
});
