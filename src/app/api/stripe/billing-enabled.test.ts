/**
 * Prove con i pagamenti ACCESI solo dentro il test (flag finto):
 * in produzione flags.payments_stripe resta false.
 */
const MOCK_USER = "11111111-1111-4111-8111-111111111111";
const OTHER = "99999999-9999-4999-8999-999999999999";
const ENTITY = "22222222-2222-4222-8222-222222222222";

const mockSessionCreate = jest.fn(async () => ({ id: "cs_1", url: "https://checkout.test/cs_1" }));
const mockConstructEvent = jest.fn();
jest.mock("stripe", () => ({
  __esModule: true,
  default: jest.fn(() => ({
    checkout: { sessions: { create: mockSessionCreate } },
    webhooks: { constructEvent: mockConstructEvent },
  })),
}));
jest.mock("@/config/flags", () => ({ flags: { payments_stripe: true } }));
jest.mock("next/server", () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => ({ body, status: init?.status ?? 200 }),
  },
}));
const mockSendActivated = jest.fn();
jest.mock("@/lib/emailService", () => ({ sendSubscriptionActivated: mockSendActivated }));

type MockRow = Record<string, unknown>;
const mockState: { entity: MockRow | null; transactions: MockRow[]; entityUpdates: MockRow[] } = {
  entity: null,
  transactions: [],
  entityUpdates: [],
};

function mockQuery(table: string) {
  const q: Record<string, unknown> = {};
  const chain = () => q;
  Object.assign(q, {
    select: chain, eq: chain, not: chain, order: chain, limit: chain, or: chain,
    maybeSingle: async () => {
      if (table === "subscription_packages") {
        return { data: { name_it: "Premium", price_monthly: "69.90", price_yearly: "699.00", is_active: true }, error: null };
      }
      if (table === "subscription_transactions") return { data: null, error: null };
      return { data: mockState.entity, error: null };
    },
    upsert: (row: MockRow) => {
      const dup = mockState.transactions.some(
        (t) => t.payment_provider === row.payment_provider && t.payment_id === row.payment_id,
      );
      if (!dup) mockState.transactions.push(row);
      return { select: async () => ({ data: dup ? [] : [{ id: "tx" }], error: null }) };
    },
    update: (row: MockRow) => {
      mockState.entityUpdates.push(row);
      return { eq: async () => ({ error: null }) };
    },
  });
  return q;
}

jest.mock("@/lib/supabaseServer", () => ({
  getServiceClient: () => ({
    auth: { getUser: async () => ({ data: { user: { id: MOCK_USER, email: "f@example.test" } }, error: null }) },
    from: (table: string) => mockQuery(table),
  }),
}));

function req(body: unknown, headers: Record<string, string> = { authorization: "Bearer jwt" }) {
  return {
    headers: { get: (k: string) => headers[k.toLowerCase()] ?? null },
    json: async () => body,
    text: async () => JSON.stringify(body),
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockState.entity = null;
  mockState.transactions = [];
  mockState.entityUpdates = [];
  process.env.STRIPE_SECRET_KEY = "sk_test_x";
  process.env.STRIPE_WEBHOOK_SECRET = "whsec_x";
  process.env.NEXT_PUBLIC_SITE_URL = "https://example.test";
});

describe("checkout con pagamenti accesi (solo test)", () => {
  it("refuses a listing owned by someone else", async () => {
    mockState.entity = { id: ENTITY, user_id: OTHER, subscription_tier: "free", subscription_expires_at: null };
    const { POST } = await import("./checkout/route");
    const res = (await POST(req({ tier: "premium", billing_period: "monthly", supplier_id: ENTITY }) as never)) as unknown as { status: number };
    expect(res.status).toBe(403);
    expect(mockSessionCreate).not.toHaveBeenCalled();
  });

  it("refuses a second subscription while one is active", async () => {
    mockState.entity = { id: ENTITY, user_id: MOCK_USER, subscription_tier: "base", subscription_expires_at: "2999-01-01T00:00:00Z" };
    const { POST } = await import("./checkout/route");
    const res = (await POST(req({ tier: "premium", billing_period: "monthly", supplier_id: ENTITY }) as never)) as unknown as { status: number };
    expect(res.status).toBe(409);
  });

  it("creates a subscription checkout for the owner with the price from the database", async () => {
    mockState.entity = { id: ENTITY, user_id: MOCK_USER, subscription_tier: "free", subscription_expires_at: null };
    const { POST } = await import("./checkout/route");
    const res = (await POST(req({ tier: "premium", billing_period: "monthly", supplier_id: ENTITY, amount: 1 }) as never)) as unknown as { status: number; body: { url: string } };
    expect(res.status).toBe(200);
    expect(res.body.url).toBe("https://checkout.test/cs_1");
    const params = (mockSessionCreate.mock.calls[0] as unknown[])[0] as { mode: string; line_items: { price_data: { unit_amount: number } }[] };
    expect(params.mode).toBe("subscription");
    expect(params.line_items[0].price_data.unit_amount).toBe(6990);
  });
});

describe("webhook con pagamenti accesi (solo test)", () => {
  const paidInvoice = {
    type: "invoice.paid",
    data: {
      object: {
        id: "in_1",
        customer: "cus_1",
        amount_paid: 6990,
        currency: "eur",
        billing_reason: "subscription_create",
        parent: {
          subscription_details: {
            subscription: "sub_1",
            metadata: { user_id: MOCK_USER, tier: "premium", billing_period: "monthly", entity_type: "supplier", entity_id: ENTITY },
          },
        },
        lines: { data: [{ period: { start: 1_798_761_600, end: 1_801_440_000 } }] },
      },
    },
  };

  it("refuses unsigned calls", async () => {
    const { POST } = await import("./webhook/route");
    const res = (await POST(req({}, {}) as never)) as unknown as { status: number };
    expect(res.status).toBe(400);
  });

  it("activates once even if Stripe sends the same invoice twice", async () => {
    mockState.entity = { id: ENTITY, user_id: MOCK_USER, name: "Fiori", email: "f@example.test", subscription_expires_at: null };
    mockConstructEvent.mockReturnValue(paidInvoice);
    const { POST } = await import("./webhook/route");
    const first = (await POST(req({}, { "stripe-signature": "sig" }) as never)) as unknown as { body: { outcome: string } };
    const second = (await POST(req({}, { "stripe-signature": "sig" }) as never)) as unknown as { body: { outcome: string } };
    expect(first.body.outcome).toBe("activated");
    expect(second.body.outcome).toBe("duplicate");
    expect(mockState.transactions).toHaveLength(1);
    expect(mockState.transactions[0]).toMatchObject({ supplier_id: ENTITY, tier: "premium", payment_id: "in_1", stripe_subscription_id: "sub_1" });
    expect(mockState.entityUpdates[0]).toMatchObject({ subscription_tier: "premium" });
    expect(mockSendActivated).toHaveBeenCalledTimes(1);
  });

  it("does not activate a listing that changed owner", async () => {
    mockState.entity = { id: ENTITY, user_id: OTHER, name: "Fiori", email: null, subscription_expires_at: null };
    mockConstructEvent.mockReturnValue(paidInvoice);
    const { POST } = await import("./webhook/route");
    const res = (await POST(req({}, { "stripe-signature": "sig" }) as never)) as unknown as { body: { outcome: string } };
    expect(res.body.outcome).toBe("entity_mismatch");
    expect(mockState.transactions).toHaveLength(0);
    expect(mockState.entityUpdates).toHaveLength(0);
  });
});
