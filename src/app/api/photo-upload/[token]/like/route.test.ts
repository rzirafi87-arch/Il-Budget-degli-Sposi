/** @jest-environment node */
const mockRequireSession = jest.fn();
const mockOpen = jest.fn();
const mockUpsert = jest.fn();
const mockDelete = jest.fn();
let mockPhotoResult: { data: unknown; error: unknown };

jest.mock("next/server", () => ({
  NextResponse: { json: (body: unknown, init?: { status?: number }) => ({ json: async () => body, status: init?.status ?? 200 }) },
}));
jest.mock("@/lib/apiSecurity", () => ({
  parseUuid: (value: unknown) => { if (typeof value !== "string") throw Object.assign(new Error("bad"), { status: 400, code: "INVALID_PHOTO_ID" }); return value; },
  requireSession: (...args: unknown[]) => mockRequireSession(...args),
  apiSecurityErrorResponse: (error: { status?: number; code?: string }, fallback: string) => ({ status: error?.status ?? 500, json: async () => ({ error: error?.code ?? fallback }) }),
}));
jest.mock("@/lib/guestPhotoLink", () => ({ openPhotoLink: (...args: unknown[]) => mockOpen(...args) }));
jest.mock("@/lib/supabaseServer", () => ({
  getServiceClient: () => ({
    from: (table: string) => {
      const builder = {
        select: () => builder, eq: () => builder,
        maybeSingle: async () => mockPhotoResult,
        upsert: (...args: unknown[]) => mockUpsert(table, ...args),
        delete: () => ({ eq: () => ({ eq: (...args: unknown[]) => mockDelete(...args) }) }),
        then: (resolve: (value: unknown) => unknown) => resolve({ count: 3, error: null }),
      };
      return builder;
    },
  }),
}));

import type { NextRequest } from "next/server";
import { POST } from "./route";

const token = "b".repeat(43);
const ctx = { params: Promise.resolve({ token }) };
const req = (body: unknown) => ({ headers: { get: () => "198.51.100.9" }, json: async () => body } as unknown as NextRequest);

describe("photo like route", () => {
  const env = process.env;
  beforeEach(() => {
    jest.clearAllMocks();
    process.env = { ...env, CELEBRATION_PREVIEW: "1", VERCEL_ENV: "preview" };
    mockRequireSession.mockResolvedValue({ userId: "user-1" });
    mockOpen.mockResolvedValue({ eventId: "event-1", eventName: null, eventType: "birthday" });
    mockPhotoResult = { data: { id: "photo-1" }, error: null };
    mockUpsert.mockResolvedValue({ error: null });
    mockDelete.mockResolvedValue({ error: null });
  });
  afterAll(() => { process.env = env; });

  it("requires a signed-in user", async () => {
    mockRequireSession.mockRejectedValue(Object.assign(new Error("no"), { status: 401, code: "AUTHENTICATION_REQUIRED" }));
    expect((await POST(req({ photoId: "photo-1", like: true }), ctx)).status).toBe(401);
    expect(mockUpsert).not.toHaveBeenCalled();
  });

  it("records one like per user and returns the count", async () => {
    const response = await POST(req({ photoId: "photo-1", like: true }), ctx);
    expect(await response.json()).toEqual({ photoId: "photo-1", liked: true, likes: 3 });
    expect(mockUpsert).toHaveBeenCalledWith("event_photo_likes", { photo_id: "photo-1", user_id: "user-1" }, { onConflict: "photo_id,user_id", ignoreDuplicates: true });
  });

  it("removes the like", async () => {
    expect((await POST(req({ photoId: "photo-1", like: false }), ctx)).status).toBe(200);
    expect(mockDelete).toHaveBeenCalledWith("user_id", "user-1");
  });

  it("refuses private photos or photos of another event", async () => {
    mockPhotoResult = { data: null, error: null };
    expect((await POST(req({ photoId: "photo-1", like: true }), ctx)).status).toBe(404);
    expect(mockUpsert).not.toHaveBeenCalled();
  });

  it("refuses a closed link", async () => {
    mockOpen.mockResolvedValue({ closed: true });
    expect((await POST(req({ photoId: "photo-1", like: true }), ctx)).status).toBe(404);
  });
});
