/** @jest-environment node */
const mockRpc = jest.fn();
const tables: Record<string, { data: unknown; error: unknown }> = {};

jest.mock("next/server", () => ({
  NextResponse: { json: (body: unknown, init?: { status?: number }) => ({ json: async () => body, status: init?.status ?? 200 }) },
}));
jest.mock("@/lib/supabaseServer", () => ({
  getServiceClient: () => ({
    from: (table: string) => { const builder = { select: () => builder, eq: () => builder, maybeSingle: async () => tables[table] }; return builder; },
    rpc: (...args: unknown[]) => mockRpc(...args),
  }),
}));

import type { NextRequest } from "next/server";
import { emptyCelebrationPlan } from "@/features/events/celebrations/model";
import { GET, PUT } from "./route";

const token = "b".repeat(43);
const eventId = "15000000-0000-4000-8000-000000000002", ownerId = "15000000-0000-4000-8000-0000000000aa";
const ctx = (value = token) => ({ params: Promise.resolve({ token: value }) });
const headers = { get: () => "198.51.100.8" };
const getReq = () => ({ headers } as unknown as NextRequest);
const putReq = (body: unknown) => ({ headers, text: async () => JSON.stringify(body) } as unknown as NextRequest);
const split = { people: [{ id: "a", name: "Anna" }, { id: "b", name: "Bruno" }], expenses: [{ id: "e", description: "Casa", amount: 80, paidBy: "a", among: [], date: null }], transfers: [] };
const plan = { ...emptyCelebrationPlan("friends-trip"), celebrantName: "Sardegna", privateNotes: "solo per chi organizza", details: { split: { people: [], expenses: [], transfers: [] } } };

describe("group link for shared expenses", () => {
  const env = process.env;
  beforeEach(() => {
    jest.clearAllMocks();
    process.env = { ...env, CELEBRATION_PREVIEW: "1", VERCEL_ENV: "preview" };
    tables.celebration_split_links = { data: { event_id: eventId, enabled: true }, error: null };
    tables.events = { data: { id: eventId, name: "Viaggio con gli amici", event_type: "friends-trip", owner_id: ownerId, currency: "EUR" }, error: null };
    tables.celebration_party_plans = { data: { revision: 4, plan }, error: null };
    mockRpc.mockResolvedValue({ data: 5, error: null });
  });
  afterAll(() => { process.env = env; });

  it("gives friends only the shared expenses, never the private notes", async () => {
    const response = await GET(getReq(), ctx());
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body).toEqual({ eventName: "Sardegna", eventType: "friends-trip", currency: "EUR", revision: 4, split: { people: [], expenses: [], transfers: [] } });
    expect(JSON.stringify(body)).not.toContain("solo per chi organizza");
  });
  it("saves only the split, keeping the rest of the plan, as the owner with the revision check", async () => {
    const response = await PUT(putReq({ revision: 4, split }), ctx());
    expect(response.status).toBe(200);
    expect(mockRpc).toHaveBeenCalledWith("save_celebration_party_plan", expect.objectContaining({ p_event_id: eventId, p_actor_id: ownerId, p_revision: 4 }));
    const saved = mockRpc.mock.calls[0][1].p_plan;
    expect(saved.privateNotes).toBe("solo per chi organizza");
    expect(saved.details.split).toEqual(split);
  });
  it("refuses stale revisions, invalid splits, extra fields and closed or malformed links", async () => {
    expect((await PUT(putReq({ revision: 3, split }), ctx())).status).toBe(409);
    expect((await PUT(putReq({ revision: 4, split: { ...split, transfers: [{ id: "t", from: "a", to: "a", amount: 1, date: null }] } }), ctx())).status).toBe(400);
    expect((await PUT(putReq({ revision: 4, split, plan }), ctx())).status).toBe(400);
    expect((await GET(getReq(), ctx("short"))).status).toBe(404);
    tables.celebration_split_links = { data: { event_id: eventId, enabled: false }, error: null };
    expect((await GET(getReq(), ctx())).status).toBe(404);
    expect((await PUT(putReq({ revision: 4, split }), ctx())).status).toBe(404);
    expect(mockRpc).not.toHaveBeenCalled();
  });
  it("is off where the celebrations are off", async () => {
    process.env = { ...env, CELEBRATION_PREVIEW: "", CELEBRATIONS_PUBLIC: "", VERCEL_ENV: "production" };
    expect((await GET(getReq(), ctx())).status).toBe(404);
  });
});
