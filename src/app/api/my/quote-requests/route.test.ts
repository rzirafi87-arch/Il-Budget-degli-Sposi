/** @jest-environment node */
const calls: { table: string; op: string; args: unknown[] }[] = [];
const results: Record<string, { data: unknown; error: unknown }> = {};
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
      for (const name of ["select", "eq", "or", "in", "order", "limit", "insert", "update", "delete"]) {
        builder[name] = (...args: unknown[]) => {
          if (["insert", "update", "delete"].includes(name)) op = name;
          calls.push({ table, op: name, args });
          return builder;
        };
      }
      const done = (list = false) => Promise.resolve(results[`${table}:${op}${list ? ":list" : ""}`] ?? { data: list ? [] : null, error: null });
      builder.maybeSingle = () => done();
      builder.single = () => done();
      builder.then = (resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) => done(true).then(resolve, reject);
      return builder;
    },
  }),
}));

import type { NextRequest } from "next/server";
import { DELETE, GET, PATCH, POST } from "./route";

const eventId = "15000000-0000-4000-8000-000000000001";
const supplierId = "25000000-0000-4000-8000-000000000002";
const requestId = "35000000-0000-4000-8000-000000000003";
const req = (body?: unknown, search = "") => ({ json: async () => body, nextUrl: { searchParams: new URLSearchParams(search) } } as unknown as NextRequest);

describe("quote requests route", () => {
  const env = process.env;
  beforeEach(() => {
    calls.length = 0;
    for (const key of Object.keys(results)) delete results[key];
    process.env = { ...env, CELEBRATION_PREVIEW: "1", VERCEL_ENV: "preview" };
    mockAccess.mockResolvedValue({ userId: "u1", currentEvent: { eventId, name: "Festa", date: "2027-05-01", eventType: "birthday" } });
  });
  afterAll(() => { process.env = env; });

  it("is hidden in Production unless switched on", async () => {
    process.env = { ...env, VERCEL_ENV: "production" };
    expect((await GET(req())).status).toBe(404);
    expect((await POST(req({}))).status).toBe(404);
    expect(mockAccess).not.toHaveBeenCalled();
  });

  it("lists only the current event's requests", async () => {
    results["quote_requests:select:list"] = { data: [], error: null };
    const response = await GET(req());
    expect(response.status).toBe(200);
    expect(calls).toContainEqual({ table: "quote_requests", op: "eq", args: ["event_id", eventId] });
  });

  it("saves a request for an existing supplier, taking the name from the catalogue", async () => {
    results["suppliers:select"] = { data: { id: supplierId, name: "Fiori Bianchi" }, error: null };
    results["quote_requests:insert"] = { data: { id: requestId, supplier_id: supplierId, location_id: null, target_name: "Fiori Bianchi" }, error: null };
    const response = await POST(req({ targetKind: "supplier", targetId: supplierId, message: "Ciao", targetName: "ignored" }));
    expect(response.status).toBe(201);
    const insert = calls.find((c) => c.op === "insert");
    expect(insert?.args[0]).toMatchObject({ event_id: eventId, supplier_id: supplierId, location_id: null, target_name: "Fiori Bianchi", created_by: "u1" });
  });

  it("refuses unknown suppliers and invalid bodies", async () => {
    results["suppliers:select"] = { data: null, error: null };
    expect((await POST(req({ targetKind: "supplier", targetId: supplierId, message: "Ciao" }))).status).toBe(404);
    expect((await POST(req({ targetKind: "supplier", targetId: supplierId }))).status).toBe(400);
  });

  it("updates and deletes only inside the current event", async () => {
    results["quote_requests:update"] = { data: null, error: null };
    expect((await PATCH(req({ id: requestId, status: "sent" }))).status).toBe(404);
    expect(calls).toContainEqual({ table: "quote_requests", op: "eq", args: ["event_id", eventId] });
    calls.length = 0;
    results["quote_requests:delete"] = { data: { id: requestId }, error: null };
    expect((await DELETE(req(undefined, `id=${requestId}`))).status).toBe(200);
    expect(calls).toContainEqual({ table: "quote_requests", op: "eq", args: ["event_id", eventId] });
  });
});
