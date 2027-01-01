jest.mock("next/server", () => ({
  NextResponse: { json: (body: unknown, init?: { status?: number }) => ({ json: async () => body, status: init?.status ?? 200 }) },
}));

const eventA = "53210000-0000-4000-8000-0000000000a0";
const giftA = "53210000-0000-4000-8000-0000000000a1";
const giftOther = "53210000-0000-4000-8000-0000000000b1";
let mockAnonymous = false;

jest.mock("@/lib/apiSecurity", () => ({
  requireEventAccess: async () => {
    if (mockAnonymous) throw { status: 401, code: "AUTHENTICATION_REQUIRED" };
    return { userId: "user-1", currentEvent: { eventId: "53210000-0000-4000-8000-0000000000a0" } };
  },
  parseUuid: (value: unknown, code: string) => { if (typeof value !== "string" || !value) throw { status: 400, code }; return value; },
  apiSecurityErrorResponse: (error: { status?: number; code?: string }, fallback: string) => ({ status: error?.status ?? 500, json: async () => ({ error: error?.code ?? fallback }) }),
}));

type Table = Record<string, unknown>[];
let mockTables: Record<string, Table> = {};
const mockCalls: { table: string; op: string; values?: Record<string, unknown>; filters: [string, unknown][] }[] = [];
jest.mock("@/lib/supabaseServer", () => ({
  getServiceClient: () => ({
    from: (table: string) => {
      const call = { table, op: "select", values: undefined as Record<string, unknown> | undefined, filters: [] as [string, unknown][] };
      mockCalls.push(call);
      const rows = () => (mockTables[table] ?? []).filter((r) => call.filters.every(([k, v]) => r[k] === v));
      const run = () => {
        if (call.op === "insert") { const row = { id: "new-id", created_at: "now", ...call.values }; (mockTables[table] ??= []).push(row); return { data: row, error: null }; }
        const found = rows()[0] ?? null;
        if (call.op === "update" && found) Object.assign(found, call.values);
        if (call.op === "delete" && found) mockTables[table] = mockTables[table].filter((r) => r !== found);
        return { data: found, error: null };
      };
      const q = {
        select: (_: string, opts?: { head?: boolean }) => { if (opts?.head) return { eq: (k: string, v: unknown) => { call.filters.push([k, v]); return Promise.resolve({ count: rows().length, error: null }); } }; return q; },
        eq: (k: string, v: unknown) => { call.filters.push([k, v]); return q; },
        order: () => q,
        then: (resolve: (v: unknown) => void) => resolve({ data: rows(), error: null }),
        insert: (values: Record<string, unknown>) => { call.op = "insert"; call.values = values; return q; },
        update: (values: Record<string, unknown>) => { call.op = "update"; call.values = values; return q; },
        delete: () => { call.op = "delete"; return q; },
        single: async () => run(),
        maybeSingle: async () => run(),
      };
      return q;
    },
  }),
}));

import type { NextRequest } from "next/server";
import { DELETE, GET, PATCH, POST } from "./route";

const request = (body?: unknown, query = "") => ({ url: `http://localhost/api/my/gift-list/contributions${query}`, json: async () => body }) as unknown as NextRequest;

describe("/api/my/gift-list/contributions", () => {
  beforeEach(() => {
    mockAnonymous = false;
    mockCalls.length = 0;
    mockTables = {
      gift_list_items: [{ id: giftA, event_id: eventA }, { id: giftOther, event_id: "other-event" }],
      gift_list_contributions: [{ id: "c1", event_id: eventA, gift_id: giftA, name: "Zii", amount: "100.00", paid: true, created_at: "a" }],
    };
  });

  it("lists only the shares of the current event, amounts as numbers", async () => {
    const res = await GET(request());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ contributions: [{ id: "c1", giftId: giftA, name: "Zii", amount: 100, paid: true }] });
    expect(mockCalls[0].filters).toContainEqual(["event_id", eventA]);
  });

  it("adds a share to a gift of the current event", async () => {
    const res = await POST(request({ giftId: giftA, name: "  Cugini ", amount: 50.5 }));
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ contribution: { id: "new-id", giftId: giftA, name: "Cugini", amount: 50.5, paid: false } });
    expect(mockCalls.at(-1)!.values).toMatchObject({ event_id: eventA, gift_id: giftA, created_by: "user-1" });
  });

  it("refuses a gift of another event and invalid shares", async () => {
    expect((await POST(request({ giftId: giftOther, name: "A", amount: 5 }))).status).toBe(404);
    for (const body of [{ giftId: giftA, name: " ", amount: 5 }, { giftId: giftA, name: "A", amount: 0 }, { giftId: giftA, name: "A", amount: 1.005 }, { giftId: giftA, name: "A", amount: "5" }, { giftId: giftA, name: "A", amount: 5, paid: "yes" }]) {
      expect((await POST(request(body))).status).toBe(400);
    }
    expect(mockTables.gift_list_contributions).toHaveLength(1);
  });

  it("stops at 100 shares per gift", async () => {
    mockTables.gift_list_contributions = Array.from({ length: 100 }, (_, i) => ({ id: `c${i}`, event_id: eventA, gift_id: giftA, name: "A", amount: 1, paid: false }));
    expect((await POST(request({ giftId: giftA, name: "B", amount: 1 }))).status).toBe(409);
  });

  it("marks a share as given and removes it, only within the current event", async () => {
    const res = await PATCH(request({ id: "c1", paid: false }));
    expect(await res.json()).toEqual({ contribution: { id: "c1", giftId: giftA, name: "Zii", amount: 100, paid: false } });
    expect(mockCalls.at(-1)!.filters).toEqual([["id", "c1"], ["event_id", eventA]]);
    expect((await PATCH(request({ id: "c1" }))).status).toBe(400);
    expect((await DELETE(request(undefined, "?id=c1"))).status).toBe(200);
    expect((await DELETE(request(undefined, "?id=c1"))).status).toBe(404);
  });

  it("requires a signed-in user with access to the event", async () => {
    mockAnonymous = true;
    expect((await GET(request())).status).toBe(401);
    expect((await POST(request({ giftId: giftA, name: "A", amount: 1 }))).status).toBe(401);
  });
});
