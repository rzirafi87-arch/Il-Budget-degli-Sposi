/** @jest-environment node */
const mockUpload = jest.fn();
const mockRemove = jest.fn();
const mockInsert = jest.fn();
const tables: Record<string, { data: unknown; error: unknown }> = {};

jest.mock("next/server", () => ({
  NextResponse: { json: (body: unknown, init?: { status?: number }) => ({ json: async () => body, status: init?.status ?? 200 }) },
}));

jest.mock("@/lib/supabaseServer", () => ({
  getServiceClient: () => ({
    from: (table: string) => {
      const builder = {
        select: () => builder, eq: () => builder,
        maybeSingle: async () => tables[table],
        insert: (row: unknown) => mockInsert(table, row),
      };
      return builder;
    },
    storage: { from: () => ({ upload: mockUpload, remove: mockRemove }) },
  }),
}));

import type { NextRequest } from "next/server";
import { GET, POST } from "./route";
import { sniffPhoto } from "@/lib/guestPhotos";

const token = "a".repeat(43);
const eventId = "15000000-0000-4000-8000-000000000001";
const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
const ctx = (value = token) => ({ params: Promise.resolve({ token: value }) });
const headers = { get: (name: string) => (name === "content-length" ? "100" : "198.51.100.7") };
const getReq = () => ({ headers } as unknown as NextRequest);
function postReq(fields: Record<string, string | Blob>) {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.set(key, value);
  return { headers, formData: async () => form } as unknown as NextRequest;
}

describe("guest photo upload route", () => {
  const env = process.env;
  beforeEach(() => {
    jest.clearAllMocks();
    process.env = { ...env, CELEBRATION_PREVIEW: "1", VERCEL_ENV: "preview" };
    tables.event_photo_links = { data: { event_id: eventId, enabled: true }, error: null };
    tables.events = { data: { id: eventId, name: "Festa di Ada", event_type: "birthday" }, error: null };
    mockUpload.mockResolvedValue({ error: null });
    mockRemove.mockResolvedValue({ error: null });
    mockInsert.mockResolvedValue({ error: null });
  });
  afterAll(() => { process.env = env; });

  it("is off on Production unless explicitly enabled", async () => {
    process.env = { ...env, CELEBRATION_PREVIEW: "1", VERCEL_ENV: "production" };
    expect((await GET(getReq(), ctx())).status).toBe(404);
  });

  it("shows only the event name for an open link", async () => {
    const response = await GET(getReq(), ctx());
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ eventName: "Festa di Ada", eventType: "birthday", maxBytes: 5 * 1024 * 1024 });
  });

  it("treats malformed, unknown and paused links as closed", async () => {
    expect((await GET(getReq(), ctx("short"))).status).toBe(404);
    tables.event_photo_links = { data: null, error: null };
    expect((await GET(getReq(), ctx())).status).toBe(404);
    tables.event_photo_links = { data: { event_id: eventId, enabled: false }, error: null };
    expect((await POST(postReq({ photo: new Blob([jpeg]), consent: "yes" }), ctx())).status).toBe(404);
    expect(mockUpload).not.toHaveBeenCalled();
  });

  it("requires consent and a real image", async () => {
    expect((await POST(postReq({ photo: new Blob([jpeg]) }), ctx())).status).toBe(400);
    expect((await POST(postReq({ photo: new Blob(["<svg/>"]), consent: "yes" }), ctx())).status).toBe(415);
    expect(mockUpload).not.toHaveBeenCalled();
  });

  it("stores a private photo under the event folder", async () => {
    const response = await POST(postReq({ photo: new Blob([jpeg]), consent: "yes", name: "  Zia Maria\u0007 " }), ctx());
    expect(response.status).toBe(201);
    const [path, , options] = mockUpload.mock.calls[0];
    expect(path).toMatch(new RegExp(`^${eventId}/[0-9a-f-]{36}\\.jpg$`));
    expect(options).toEqual({ contentType: "image/jpeg", upsert: false });
    expect(mockInsert).toHaveBeenCalledWith("event_photos", expect.objectContaining({ event_id: eventId, object_path: path, uploader_name: "Zia Maria", visibility: "private", mime_type: "image/jpeg" }));
  });

  it("removes the file again when the event limit is reached", async () => {
    mockInsert.mockResolvedValue({ error: { code: "22023", message: "EVENT_PHOTO_LIMIT_REACHED" } });
    const response = await POST(postReq({ photo: new Blob([jpeg]), consent: "yes" }), ctx());
    expect(response.status).toBe(409);
    expect(mockRemove).toHaveBeenCalledWith([mockUpload.mock.calls[0][0]]);
  });
});

describe("sniffPhoto", () => {
  it("recognises jpeg, png and webp only", () => {
    expect(sniffPhoto(jpeg)).toBe("image/jpeg");
    expect(sniffPhoto(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("image/png");
    expect(sniffPhoto(new TextEncoder().encode("RIFF0000WEBPVP8 "))).toBe("image/webp");
    expect(sniffPhoto(new TextEncoder().encode("GIF89a"))).toBeNull();
  });
});
