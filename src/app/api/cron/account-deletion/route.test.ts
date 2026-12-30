/** @jest-environment node */
const mockDelete = jest.fn();
let mockDue: { data: unknown; error: unknown };

jest.mock("next/server", () => ({
  NextResponse: { json: (body: unknown, init?: { status?: number }) => ({ json: async () => body, status: init?.status ?? 200 }) },
}));
jest.mock("@/lib/accountDeletion", () => ({ deleteAccountData: (...args: unknown[]) => mockDelete(...args) }));
jest.mock("@/lib/supabaseServer", () => ({
  getServiceClient: () => ({ from: () => ({ select: () => ({ eq: () => ({ lte: () => ({ order: () => ({ limit: async () => mockDue }) }) }) }) }) }),
}));

import type { NextRequest } from "next/server";
import { GET } from "./route";

const req = (auth?: string) => ({ headers: { get: (name: string) => name === "authorization" ? auth ?? null : null } } as unknown as NextRequest);

describe("account deletion cron", () => {
  const env = process.env;
  beforeEach(() => {
    jest.clearAllMocks();
    process.env = { ...env, CRON_SECRET: "s3cret" };
    mockDue = { data: [{ user_id: "a" }, { user_id: "b" }], error: null };
  });
  afterAll(() => { process.env = env; });

  it("refuses calls without the cron secret", async () => {
    expect((await GET(req("Bearer nope"))).status).toBe(401);
    expect(mockDelete).not.toHaveBeenCalled();
  });

  it("processes due requests and reports the outcome", async () => {
    mockDelete.mockResolvedValueOnce("deleted").mockResolvedValueOnce("shared_event");
    const response = await GET(req("Bearer s3cret"));
    expect(await response.json()).toEqual({ deleted: 1, shared_event: 1, pending: 0 });
    expect(mockDelete).toHaveBeenCalledWith("a");
  });
});
