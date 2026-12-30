jest.mock("next/server", () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => ({ json: async () => body, status: init?.status ?? 200 }),
  },
}));

const mockEventA = "53210000-0000-4000-8000-000000000010";
const mockUserId = "53210000-0000-4000-8000-000000000001";
let mockAnonymous = false;

jest.mock("@/lib/apiSecurity", () => ({
  requireEventAccess: async () => {
    if (mockAnonymous) throw { status: 401, code: "AUTHENTICATION_REQUIRED" };
    return { userId: mockUserId, currentEvent: { eventId: mockEventA, eventType: "wedding", date: "2027-06-12", name: "Nozze" } };
  },
  apiSecurityErrorResponse: (error: { status?: number; code?: string }, fallback: string) => ({
    status: error?.status ?? 500, json: async () => ({ error: error?.code ?? fallback }),
  }),
}));

const mockCalls: { op: string; values?: unknown; filters: [string, unknown][]; options?: unknown }[] = [];
let mockStored: unknown = null;
jest.mock("@/lib/supabaseServer", () => ({
  getServiceClient: () => ({
    from: (table: string) => {
      if (table !== "honeymoon_plans") throw new Error(`unexpected table ${table}`);
      const call: (typeof mockCalls)[number] = { op: "select", filters: [] };
      mockCalls.push(call);
      const q = {
        select: () => q,
        eq: (c: string, v: unknown) => { call.filters.push([c, v]); return q; },
        upsert: (values: unknown, options: unknown) => { call.op = "upsert"; call.values = values; call.options = options; return q; },
        maybeSingle: async () => ({ data: mockStored ? { plan: mockStored, updated_at: "now" } : null, error: null }),
        single: async () => ({ data: { updated_at: "now" }, error: null }),
      };
      return q;
    },
  }),
}));

import { GET, PUT } from "./route";

const req = (body?: unknown, headers: Record<string, string> = {}) => ({
  headers: { get: (k: string) => headers[k] ?? null },
  json: async () => body,
}) as never;

beforeEach(() => { mockCalls.length = 0; mockStored = null; mockAnonymous = false; });

it("reads only the current event's plan and returns the wedding date", async () => {
  const res = await GET(req());
  const body = await res.json();
  expect(res.status).toBe(200);
  expect(body.plan).toBeNull();
  expect(body.event.date).toBe("2027-06-12");
  expect(mockCalls[0].filters).toEqual([["event_id", mockEventA]]);
});

it("saves a valid plan on the current event, with the author", async () => {
  const res = await PUT(req({ plan: { budget: 5000, days: 10, style: "relax", departure: "2027-06-13" } }));
  expect(res.status).toBe(200);
  expect(mockCalls[0]).toMatchObject({ op: "upsert", options: { onConflict: "event_id" } });
  expect(mockCalls[0].values).toMatchObject({ event_id: mockEventA, updated_by: mockUserId, plan: { budget: 5000, style: "relax" } });
});

it("rejects invalid plans without touching the database", async () => {
  const res = await PUT(req({ plan: { days: -3 } }));
  expect(res.status).toBe(400);
  expect((await res.json()).error).toBe("HONEYMOON_DAYS_INVALID");
  expect(mockCalls).toHaveLength(0);
});

it("refuses a save meant for another event", async () => {
  const res = await PUT(req({ plan: {} }, { "X-Expected-Event-Id": "53210000-0000-4000-8000-000000000099" }));
  expect(res.status).toBe(409);
  expect(mockCalls).toHaveLength(0);
});

it("asks to sign in", async () => {
  mockAnonymous = true;
  expect((await GET(req())).status).toBe(401);
  expect((await PUT(req({ plan: {} }))).status).toBe(401);
});
