/** @jest-environment node */
const calls: { table: string; op: string; args: unknown[] }[] = [];
const results: Record<string, { data: unknown; error: unknown; count?: number }> = {};
const mockAccess = jest.fn();

jest.mock("next/server", () => ({
  NextResponse: { json: (body: unknown, init?: { status?: number }) => ({ json: async () => body, status: init?.status ?? 200 }) },
}));
jest.mock("@/lib/apiSecurity", () => ({
  requireEventAccess: (...args: unknown[]) => mockAccess(...args),
  apiSecurityErrorResponse: (_e: unknown, code: string) => ({ json: async () => ({ error: code }), status: 500 }),
}));
jest.mock("@/lib/supabaseServer", () => ({
  getServiceClient: () => ({
    from: (table: string) => {
      let op = "select";
      const builder: Record<string, unknown> = {};
      for (const name of ["select", "eq", "order", "limit", "insert", "update", "delete", "upsert"]) {
        builder[name] = (...args: unknown[]) => {
          if (["insert", "update", "delete", "upsert"].includes(name)) op = name;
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
const req = (body?: unknown, search = "") => ({ json: async () => body, nextUrl: { searchParams: new URLSearchParams(search) } } as unknown as NextRequest);
const writes = (op: string) => calls.filter((c) => c.op === op);

describe("organiser messages and date poll route", () => {
  const env = process.env;
  beforeEach(() => {
    calls.length = 0;
    for (const key of Object.keys(results)) delete results[key];
    process.env = { ...env, CELEBRATION_PREVIEW: "1", VERCEL_ENV: "preview" };
    mockAccess.mockResolvedValue({ userId: "u1", currentEvent: { eventId, eventType: "birthday" } });
    results["event_rsvp_links:select"] = { data: { token: "t".repeat(43), enabled: true }, error: null };
  });
  afterAll(() => { process.env = env; });

  it("is hidden in Production unless switched on, and for secret proposals", async () => {
    process.env = { ...env, VERCEL_ENV: "production", EVENT_RSVP_PUBLIC: "1" };
    expect((await GET(req(undefined, `eventId=${eventId}`))).status).toBe(404);
    expect(mockAccess).not.toHaveBeenCalled();
    process.env = { ...env, CELEBRATION_PREVIEW: "1", VERCEL_ENV: "preview" };
    mockAccess.mockResolvedValue({ userId: "u1", currentEvent: { eventId, eventType: "proposal" } });
    expect((await GET(req(undefined, `eventId=${eventId}`))).status).toBe(404);
  });

  it("works only on the event open in the app", async () => {
    expect((await GET(req(undefined, "eventId=other"))).status).toBe(409);
    expect((await POST(req({ eventId: "other", action: "announce", body: "Ciao" }))).status).toBe(409);
    expect(mockAccess).toHaveBeenCalledWith(expect.anything(), "owner-or-partner");
  });

  it("returns the votes with names to the organiser", async () => {
    results["event_date_polls:select"] = { data: { options: [{ id: "aaaaaaaa", date: "2027-05-01", time: "" }, { id: "bbbbbbbb", date: "2027-05-08", time: "" }], open: true, chosen_option: null }, error: null };
    results["event_date_poll_votes:select:list"] = { data: [{ id: "v1", name: "Bruno", answers: { bbbbbbbb: "yes" }, updated_at: "2026-12-30T10:00:00Z" }], error: null };
    const body = await (await GET(req(undefined, `eventId=${eventId}`))).json();
    expect(body.poll.votes).toEqual([{ id: "v1", name: "Bruno", answers: { bbbbbbbb: "yes" }, updatedAt: "2026-12-30T10:00:00Z" }]);
    expect(body.poll.best).toBe("bbbbbbbb");
  });

  it("posts a cleaned message and refuses empty ones or more than 50", async () => {
    results["event_announcements:select:list"] = { data: [], error: null, count: 3 };
    expect((await POST(req({ eventId, action: "announce", body: "  Ritrovo alle 18  " }))).status).toBe(200);
    expect(writes("insert")[0].args[0]).toEqual({ event_id: eventId, body: "Ritrovo alle 18", created_by: "u1" });
    expect((await POST(req({ eventId, action: "announce", body: "   " }))).status).toBe(400);
    results["event_announcements:select:list"] = { data: [], error: null, count: 50 };
    expect((await POST(req({ eventId, action: "announce", body: "Altro" }))).status).toBe(409);
  });

  it("saves checked dates and reopens the poll", async () => {
    expect((await POST(req({ eventId, action: "savePoll", options: [{ date: "2027-05-01" }] }))).status).toBe(400);
    expect((await POST(req({ eventId, action: "savePoll", options: [{ date: "2027-05-08" }, { date: "2027-05-01", time: "18:00" }] }))).status).toBe(200);
    const saved = writes("upsert")[0].args[0] as { options: { date: string }[]; open: boolean; chosen_option: null };
    expect(saved.options.map((o) => o.date)).toEqual(["2027-05-01", "2027-05-08"]);
    expect(saved).toEqual(expect.objectContaining({ event_id: eventId, open: true, chosen_option: null }));
  });

  it("closes with a date that belongs to the poll only", async () => {
    results["event_date_polls:select"] = { data: { options: [{ id: "aaaaaaaa", date: "2027-05-01", time: "" }, { id: "bbbbbbbb", date: "2027-05-08", time: "" }], open: true, chosen_option: null }, error: null };
    expect((await POST(req({ eventId, action: "closePoll", chosenOption: "cccccccc" }))).status).toBe(400);
    expect((await POST(req({ eventId, action: "closePoll", chosenOption: "bbbbbbbb" }))).status).toBe(200);
    expect(writes("update")[0].args[0]).toEqual(expect.objectContaining({ open: false, chosen_option: "bbbbbbbb" }));
    expect((await POST(req({ eventId, action: "nope" }))).status).toBe(400);
  });
});
