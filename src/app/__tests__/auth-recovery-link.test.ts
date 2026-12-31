const mockSendMail = jest.fn();
const mockGenerateLink = jest.fn();

jest.mock("@/lib/authRateLimit", () => ({
  checkAuthRateLimit: async () => ({ allowed: true, resetAt: Date.now() + 1000 }),
}));
jest.mock("@/lib/mailer", () => ({
  siteUrl: () => "https://app.example.test",
  emailLocaleFromRequest: () => "it",
  recoverySubject: () => "Reset",
  recoveryTemplate: (link: string) => `<a href="${link}">reset</a>`,
  sendMail: (...args: unknown[]) => mockSendMail(...args),
}));
jest.mock("@/lib/supabaseServer", () => ({
  getServiceClient: () => ({ auth: { admin: { generateLink: mockGenerateLink } } }),
}));

async function recover(email: string) {
  const { POST } = await import("../api/auth/recovery/route");
  return POST({ json: async () => ({ email }), headers: new Headers() } as unknown as import("next/server").NextRequest);
}

describe("password recovery email", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    delete process.env.PLAYWRIGHT_LOCAL_SUPABASE;
    mockSendMail.mockResolvedValue({ id: "sent" });
  });

  it("sends a link our callback can verify, not the implicit-flow action link", async () => {
    mockGenerateLink.mockResolvedValue({
      data: { properties: { action_link: "https://auth.example.test/verify-secret", hashed_token: "recovery-hash" } },
      error: null,
    });
    const response = await recover("qa@example.com");
    expect(response.status).toBe(200);
    expect(mockGenerateLink).toHaveBeenCalledWith(expect.objectContaining({ type: "recovery", email: "qa@example.com" }));
    const html = String(mockSendMail.mock.calls[0]?.[2]);
    expect(html).toContain("https://app.example.test/it/reset-password?token_hash=recovery-hash&type=recovery");
    expect(html).not.toContain("verify-secret");
  });

  it("gives the same answer and sends nothing for an unknown address", async () => {
    mockGenerateLink.mockResolvedValue({ data: { properties: null }, error: { code: "user_not_found" } });
    const response = await recover("nobody@example.com");
    expect(response.status).toBe(200);
    expect(mockSendMail).not.toHaveBeenCalled();
  });
});
