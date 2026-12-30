/** @jest-environment node */
const mockRequireEventAccess = jest.fn();
const mockUpdate = jest.fn();
const results: Record<string, { data: unknown; error: unknown }> = {};

jest.mock("next/server", () => ({
  NextResponse: { json: (body: unknown, init?: { status?: number }) => ({ json: async () => body, status: init?.status ?? 200 }) },
}));
jest.mock("@/lib/apiSecurity", () => ({
  parseUuid: (value: string) => value,
  requireEventAccess: (...args: unknown[]) => mockRequireEventAccess(...args),
  apiSecurityErrorResponse: (error: { status?: number; code?: string }, fallback: string) => ({ status: error?.status ?? 500, json: async () => ({ error: error?.code ?? fallback }) }),
}));
jest.mock("@/lib/supabaseServer", () => ({
  getServiceClient: () => ({
    from: (table: string) => {
      const builder = {
        select: () => builder, eq: () => builder, order: () => builder, in: async () => ({ data: [{ photo_id: "p1" }, { photo_id: "p1" }], error: null }), limit: async () => results[`${table}:list`],
        maybeSingle: async () => results[table],
        update: (values: unknown) => { mockUpdate(table, values); return builder; },
      };
      return builder;
    },
    storage: { from: () => ({ createSignedUrls: async (paths: string[]) => ({ data: paths.map((path) => ({ path, signedUrl: `https://signed/${path}` })), error: null }) }) },
  }),
}));

import type { NextRequest } from "next/server";
import { GET } from "./route";
import { PATCH } from "./[id]/route";

const eventId = "15000000-0000-4000-8000-000000000001";
const req = (query: string, body?: unknown) => ({ nextUrl: new URL(`https://x/api/my/photos${query}`), json: async () => body } as unknown as NextRequest);

describe("organiser photo routes", () => {
  const env = process.env;
  beforeEach(() => {
    jest.clearAllMocks();
    process.env = { ...env, CELEBRATION_PREVIEW: "1", VERCEL_ENV: "preview" };
    mockRequireEventAccess.mockResolvedValue({ userId: "u1", currentEvent: { eventId } });
    results.event_photo_links = { data: { token: "t".repeat(43), enabled: true, max_photos: 200 }, error: null };
    results["event_photos:list"] = { data: [{ id: "p1", object_path: `${eventId}/p1.jpg`, uploader_name: null, visibility: "private", created_at: "2026-12-27" }], error: null };
    results.event_photos = { data: { id: "p1", visibility: "public" }, error: null };
  });
  afterAll(() => { process.env = env; });

  it("refuses a request for another event than the selected one", async () => {
    expect((await GET(req("?eventId=other"))).status).toBe(409);
  });

  it("returns the link and signed photo URLs for the selected event", async () => {
    const body = await (await GET(req(`?eventId=${eventId}`))).json();
    expect(body.link).toEqual({ token: "t".repeat(43), enabled: true, maxPhotos: 200 });
    expect(body.photos[0]).toMatchObject({ id: "p1", visibility: "private", url: `https://signed/${eventId}/p1.jpg`, likes: 2 });
  });

  it("only accepts private or public as visibility", async () => {
    const ctx = { params: Promise.resolve({ id: "p1" }) };
    expect((await PATCH(req("", { eventId, visibility: "everyone" }), ctx)).status).toBe(400);
    expect((await PATCH(req("", { eventId, visibility: "public" }), ctx)).status).toBe(200);
    expect(mockUpdate).toHaveBeenCalledWith("event_photos", { visibility: "public" });
  });
});
