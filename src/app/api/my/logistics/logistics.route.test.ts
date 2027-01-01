jest.mock("next/server", () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => ({ json: async () => body, status: init?.status ?? 200 }),
  },
}));

const mockEventA = "53210000-0000-4000-8000-000000000010";
const mockUserId = "53210000-0000-4000-8000-000000000001";
const mockGuest = "11111111-1111-4111-8111-111111111111";
const mockOther = "99999999-9999-4999-8999-999999999999";
let mockAnonymous = false;

jest.mock("@/lib/apiSecurity", () => ({
  requireEventAccess: async () => {
    if (mockAnonymous) throw { status: 401, code: "AUTHENTICATION_REQUIRED" };
    return { userId: mockUserId, currentEvent: { eventId: mockEventA, eventType: "wedding", date: null, name: "Nozze" } };
  },
  apiSecurityErrorResponse: (error: { status?: number; code?: string }, fallback: string) => ({
    status: error?.status ?? 500, json: async () => ({ error: error?.code ?? fallback }),
  }),
}));

type Call = { table: string; op: string; values?: Record<string, unknown>; filters: [string, unknown][] };
const mockCalls: Call[] = [];
let mockStored: Record<string, unknown> | null = null;
jest.mock("@/lib/supabaseServer", () => ({
  getServiceClient: () => ({
    from: (table: string) => {
      const call: Call = { table, op: "select", filters: [] };
      mockCalls.push(call);
      const q = {
        select: () => q,
        eq: (c: string, v: unknown) => { call.filters.push([c, v]); return table === "guests" ? Promise.resolve({ data: [{ id: mockGuest }], error: null }) : q; },
        limit: async () => ({ data: [{ ceremony_type: "religious", wedding_date: "2027-09-18" }], error: null }),
        upsert: (values: Record<string, unknown>) => { call.op = "upsert"; call.values = values; return q; },
        maybeSingle: async () => ({ data: mockStored, error: null }),
        single: async () => ({ data: { updated_at: "now" }, error: null }),
      };
      return q;
    },
  }),
}));

import * as shuttles from "./shuttles/route";
import * as deadlines from "./deadlines/route";

const req = (body?: unknown) => ({ headers: { get: () => null }, json: async () => body }) as never;
const run = { id: "run-a", label: "Andata", leg: "outbound", vehicle: "bus", seats: 54, company: "", contact: "", cost: null, expenseId: null, stops: [{ id: "s1", place: "Piazza", time: "10:00", note: "" }] };

beforeEach(() => { mockCalls.length = 0; mockStored = null; mockAnonymous = false; });

it("saves only the shuttles column of the current event and drops guests of other events", async () => {
  const res = await shuttles.PUT(req({ plan: { version: 1, runs: [run], riders: [{ guestId: mockGuest, runId: "run-a", stopId: "s1" }, { guestId: mockOther, runId: "run-a", stopId: null }] } }));
  expect(res.status).toBe(200);
  const upsert = mockCalls.find((c) => c.op === "upsert");
  expect(upsert?.table).toBe("event_logistics");
  expect(Object.keys(upsert?.values ?? {}).sort()).toEqual(["event_id", "shuttles", "updated_by"]);
  expect(upsert?.values?.event_id).toBe(mockEventA);
  expect((upsert?.values?.shuttles as { riders: unknown[] }).riders).toEqual([{ guestId: mockGuest, runId: "run-a", stopId: "s1" }]);
  expect(mockCalls.find((c) => c.table === "guests")?.filters).toEqual([["event_id", mockEventA]]);
});

it("refuses a malformed shuttle plan", async () => {
  const res = await shuttles.PUT(req({ plan: { version: 1, runs: [{ ...run, seats: 500 }], riders: [] } }));
  expect(res.status).toBe(400);
  expect(mockCalls.some((c) => c.op === "upsert")).toBe(false);
});

it("saves only the deadlines column", async () => {
  const res = await deadlines.PUT(req({ plan: { version: 1, rite: "civil", flags: [], done: ["cBook"], custom: [] } }));
  expect(res.status).toBe(200);
  const upsert = mockCalls.find((c) => c.op === "upsert");
  expect(Object.keys(upsert?.values ?? {}).sort()).toEqual(["deadlines", "event_id", "updated_by"]);
});

it("reads the schedule with the rite and date of the wedding card", async () => {
  mockStored = { deadlines: {}, shuttles: { version: 1, runs: [run], riders: [] }, updated_at: "now" };
  const res = await deadlines.GET(req());
  const body = await res.json() as { plan: unknown; cardRite: string; shuttleRuns: number; event: { date: string } };
  expect(body).toMatchObject({ plan: null, cardRite: "religious", shuttleRuns: 1, event: { date: "2027-09-18" } });
});

it("needs a signed-in user", async () => {
  mockAnonymous = true;
  expect((await shuttles.GET(req())).status).toBe(401);
  expect((await deadlines.PUT(req({ plan: {} }))).status).toBe(401);
});
