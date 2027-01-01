const insert = jest.fn();
const mockGetServiceClient = jest.fn();
const mockGenerateLink = jest.fn();

jest.mock("@/lib/authRateLimit", () => ({
  checkAuthRateLimit: async () => ({ allowed: true, resetAt: Date.now() + 1000 }),
}));
jest.mock("@/lib/mailer", () => ({
  siteUrl: () => "http://localhost",
  confirmationSubject: () => "Confirm account",
  confirmationTemplate: () => "confirmation",
  sendMail: jest.fn(async () => undefined),
}));
jest.mock("@/lib/publicId", () => ({ generatePublicId: () => "public-id" }));
jest.mock("@/lib/supabaseServer", () => ({ getServiceClient: () => mockGetServiceClient() }));

describe("registration API event type guard", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGenerateLink.mockImplementation(async (input: { email: string; options?: { data?: Record<string, unknown> } }) => ({
      data: {
        user: {
          id: "owner-id",
          email: input.email,
          created_at: new Date().toISOString(),
          user_metadata: input.options?.data,
        },
        properties: { action_link: "http://localhost/confirm", hashed_token: "signup-hash" },
      },
      error: null,
    }));
    insert.mockImplementation((payload) => ({
      select: () => ({ single: async () => ({ data: { id: "event-id" }, error: null }) }),
      payload,
    }));
    mockGetServiceClient.mockReturnValue({
      auth: { admin: {
        generateLink: mockGenerateLink,
        inviteUserByEmail: jest.fn(),
        deleteUser: jest.fn(),
      } },
      from: () => ({ insert }),
      rpc: async () => ({ error: null }),
    });
  });

  async function post(eventType: unknown) {
    const { POST } = await import("../api/auth/register/route");
    return POST({
      json: async () => ({ primaryEmail: "qa@example.com", password: "valid-pass-123", eventType }),
    } as unknown as import("next/server").NextRequest);
  }

  it("accepts wedding and persists only the canonical slug", async () => {
    const response = await post("wedding");
    expect(response.status).toBe(200);
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ event_type: "wedding" }));
  });

  it.each([
    ["baptism", 409, "EVENT_TYPE_COMING_SOON"],
    ["internal-preview", 400, "EVENT_TYPE_INTERNAL_ONLY"],
    ["invented-event", 400, "EVENT_TYPE_UNKNOWN"],
  ])("rejects %s before creating a user or event", async (eventType, status, code) => {
    const response = await post(eventType);
    expect(response.status).toBe(status);
    expect(await response.json()).toMatchObject({ ok: false, code });
    expect(mockGetServiceClient).not.toHaveBeenCalled();
    expect(insert).not.toHaveBeenCalled();
  });

  async function postBody(body: Record<string, unknown>) {
    const { POST } = await import("../api/auth/register/route");
    return POST({ json: async () => ({ primaryEmail: "pro@example.com", password: "valid-pass-123", ...body }) } as unknown as import("next/server").NextRequest);
  }

  it.each([
    ["supplier", "/it/fornitori-dashboard"],
    ["planner", "/it/anteprima/feste"],
  ])("creates only the account for a %s and records the role", async (accountRole, next) => {
    const response = await postBody({ accountRole, next });
    expect(response.status).toBe(200);
    expect(insert).not.toHaveBeenCalled();
    expect(mockGenerateLink).toHaveBeenCalledWith(expect.objectContaining({
      options: expect.objectContaining({ data: expect.objectContaining({ account_role: accountRole }) }),
    }));
  });

  it("refuses a professional role with an unexpected landing page", async () => {
    const response = await postBody({ accountRole: "supplier", next: "/it/dashboard" });
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ code: "INVALID_ACCOUNT_ROLE" });
    expect(mockGetServiceClient).not.toHaveBeenCalled();
  });

  it("records hosts as hosts", async () => {
    await postBody({ eventType: "wedding" });
    expect(mockGenerateLink).toHaveBeenCalledWith(expect.objectContaining({
      options: expect.objectContaining({ data: expect.objectContaining({ account_role: "host" }) }),
    }));
  });
});
