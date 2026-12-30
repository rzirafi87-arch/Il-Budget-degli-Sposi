/** @jest-environment node */
const mockRpc = jest.fn();
const tables: Record<string, { data: unknown; error: unknown }> = {};

jest.mock("next/server", () => ({
  NextResponse: { json: (body: unknown, init?: { status?: number }) => ({ json: async () => body, status: init?.status ?? 200 }) },
}));

jest.mock("@/lib/supabaseServer", () => ({
  getServiceClient: () => ({
    from: (table: string) => {
      const result = () => tables[table];
      const builder: Record<string, unknown> = {
        select: () => builder, eq: () => builder, order: () => builder,
        limit: async () => result(), maybeSingle: async () => result(),
      };
      return builder;
    },
    rpc: mockRpc,
  }),
}));

import type { NextRequest } from "next/server";
import { GET, POST } from "./route";
import { editHash } from "@/lib/eventRsvp";

const token = "a".repeat(43);
const eventId = "15000000-0000-4000-8000-000000000001";
const key = "f".repeat(64);
const ctx = (value = token) => ({ params: Promise.resolve({ token: value }) });
const headers = { get: () => "198.51.100.10" };
const getReq = () => ({ headers } as unknown as NextRequest);
const postReq = (body: unknown) => ({ headers, json: async () => body } as unknown as NextRequest);
const options = [{ id: "aaaaaaaa", date: "2027-05-01", time: "18:00" }, { id: "bbbbbbbb", date: "2027-05-08", time: "" }];

describe("guest messages and date poll route", () => {
  const env = process.env;
  beforeEach(() => {
    jest.clearAllMocks();
    process.env = { ...env, CELEBRATION_PREVIEW: "1", VERCEL_ENV: "preview" };
    tables.event_rsvp_links = { data: { event_id: eventId, enabled: true }, error: null };
    tables.events = { data: { id: eventId, event_type: "birthday" }, error: null };
    tables.event_announcements = { data: [{ id: "m1", body: "Ritrovo alle 18", created_at: "2026-12-30T10:00:00Z", created_by: "SECRET" }], error: null };
    tables.event_date_polls = { data: { options, open: true, chosen_option: null }, error: null };
    tables.event_date_poll_votes = { data: [{ answers: { aaaaaaaa: "yes", bbbbbbbb: "no" } }, { answers: { aaaaaaaa: "maybe" } }], error: null };
    mockRpc.mockResolvedValue({ data: { voteId: "15000000-0000-4000-8000-000000000009" }, error: null });
  });
  afterAll(() => { process.env = env; });

  it("is off in Production unless both switches are on", async () => {
    process.env = { ...env, CELEBRATION_PREVIEW: "1", VERCEL_ENV: "production", EVENT_RSVP_PUBLIC: "1" };
    expect((await GET(getReq(), ctx())).status).toBe(404);
    expect((await POST(postReq({}), ctx())).status).toBe(404);
    process.env.EVENT_GUEST_UPDATES_PUBLIC = "1";
    expect((await GET(getReq(), ctx())).status).toBe(200);
  });

  it("shows messages and totals, never who voted", async () => {
    const res = await GET(getReq(), ctx());
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.announcements).toEqual([{ id: "m1", body: "Ritrovo alle 18", createdAt: "2026-12-30T10:00:00Z" }]);
    expect(body.poll).toEqual({ options, open: true, chosenOption: null, voters: 2, best: "aaaaaaaa",
      tally: { aaaaaaaa: { yes: 1, maybe: 1, no: 0 }, bbbbbbbb: { yes: 0, maybe: 0, no: 1 } } });
    expect(JSON.stringify(body)).not.toContain("SECRET");
  });

  it("closed links, secret proposals and bad tokens show nothing", async () => {
    expect((await GET(getReq(), ctx("short"))).status).toBe(404);
    tables.events = { data: { id: eventId, event_type: "proposal" }, error: null };
    expect((await GET(getReq(), ctx())).status).toBe(404);
    tables.event_rsvp_links = { data: { event_id: eventId, enabled: false }, error: null };
    expect((await GET(getReq(), ctx())).status).toBe(404);
  });

  it("saves a vote with the hash of the device key only", async () => {
    const res = await POST(postReq({ voteId: null, editKey: key, name: " Bruno ", answers: { aaaaaaaa: "yes" } }), ctx());
    expect(res.status).toBe(200);
    expect(mockRpc).toHaveBeenCalledWith("submit_event_date_vote", { p_token: token, p_vote: null, p_edit_hash: editHash(key), p_name: "Bruno", p_answers: { aaaaaaaa: "yes" } });
  });

  it("refuses malformed votes before the database", async () => {
    for (const body of [
      { voteId: null, editKey: "x", name: "B", answers: { aaaaaaaa: "yes" } },
      { voteId: "nope", editKey: key, name: "B", answers: { aaaaaaaa: "yes" } },
      { voteId: null, editKey: key, name: " ", answers: { aaaaaaaa: "yes" } },
      { voteId: null, editKey: key, name: "B", answers: {} },
      { voteId: null, editKey: key, name: "B", answers: { aaaaaaaa: "forse" } },
      { voteId: null, editKey: key, name: "B", answers: ["yes"] },
    ]) expect((await POST(postReq(body), ctx())).status).toBe(400);
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it("maps database refusals", async () => {
    const cases: [string, number, string][] = [["DATE_POLL_CLOSED", 409, "POLL_CLOSED"], ["RSVP_LINK_CLOSED", 404, "LINK_CLOSED"], ["DATE_VOTE_UNAVAILABLE", 409, "VOTE_UNAVAILABLE"], ["DATE_POLL_LIMIT_REACHED", 409, "POLL_LIMIT_REACHED"], ["boom", 503, "VOTE_SAVE_FAILED"]];
    for (const [message, status, code] of cases) {
      mockRpc.mockResolvedValueOnce({ data: null, error: { message, code: "X" } });
      const res = await POST(postReq({ voteId: null, editKey: key, name: "B", answers: { aaaaaaaa: "yes" } }), ctx());
      expect(res.status).toBe(status);
      expect((await res.json()).error).toBe(code);
    }
  });
});
