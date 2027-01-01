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
import { POST } from "./route";
import { editHash } from "@/lib/eventRsvp";

const token = "b".repeat(43);
const eventId = "15000000-0000-4000-8000-000000000002";
const responseId = "25000000-0000-4000-8000-000000000003";
const key = "e".repeat(64);
const ctx = { params: Promise.resolve({ token }) };
const headers = { get: () => "198.51.100.10" };
const req = (body: unknown) => ({ headers, json: async () => body } as unknown as NextRequest);

describe("guest reply status", () => {
  const env = process.env;
  beforeEach(() => {
    jest.clearAllMocks();
    process.env = { ...env, CELEBRATION_PREVIEW: "1", VERCEL_ENV: "preview" };
    tables.event_rsvp_links = { data: { event_id: eventId, enabled: true }, error: null };
    tables.event_rsvp_responses = { data: { id: responseId, edit_hash: editHash(key), attending: true, waitlisted: true }, error: null };
    mockRpc.mockResolvedValue({ data: 2, error: null });
  });
  afterAll(() => { process.env = env; });

  it("tells the guest their place in line", async () => {
    const response = await POST(req({ responseId, editKey: key }), ctx);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ attending: true, waitlisted: true, position: 2 });
    expect(mockRpc).toHaveBeenCalledWith("event_rsvp_waitlist_position", { p_event_id: eventId, p_response: responseId });
  });

  it("shows a confirmed guest as confirmed", async () => {
    tables.event_rsvp_responses = { data: { id: responseId, edit_hash: editHash(key), attending: true, waitlisted: false }, error: null };
    expect(await (await POST(req({ responseId, editKey: key }), ctx)).json()).toEqual({ attending: true, waitlisted: false, position: null });
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it("answers only the device holding the key", async () => {
    expect((await POST(req({ responseId, editKey: "d".repeat(64) }), ctx)).status).toBe(404);
    expect((await POST(req({ responseId: "nope", editKey: key }), ctx)).status).toBe(400);
  });

  it("stays closed when the link is off or the feature is off", async () => {
    tables.event_rsvp_links = { data: { event_id: eventId, enabled: false }, error: null };
    expect((await POST(req({ responseId, editKey: key }), ctx)).status).toBe(404);
    process.env = { ...env, VERCEL_ENV: "production" };
    expect((await POST(req({ responseId, editKey: key }), ctx)).status).toBe(404);
  });
});
