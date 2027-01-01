/** @jest-environment node */
const calls: string[] = [];
const mockDocs = jest.fn();
const mockPhotos = jest.fn();
const mockDeleteUser = jest.fn();
let mockOwned: { data: unknown; error: unknown };
let mockPartners: { data: unknown; error: unknown };
let mockDetachError: unknown;

jest.mock("@/lib/eventDocumentCleanup", () => ({ cleanupEventDocuments: (...args: unknown[]) => { calls.push("docs"); return mockDocs(...args); } }));
jest.mock("@/lib/eventPhotoCleanup", () => ({ cleanupEventPhotos: (...args: unknown[]) => { calls.push("photos"); return mockPhotos(...args); } }));
const mockShowcase = jest.fn();
jest.mock("@/lib/catalogShowcase", () => ({ cleanupShowcasePhotos: (...args: unknown[]) => { calls.push("showcase"); return mockShowcase(...args); } }));
const mockGallery = jest.fn();
jest.mock("@/lib/catalogGallery", () => ({ cleanupGalleryMedia: (...args: unknown[]) => { calls.push("gallery"); return mockGallery(...args); } }));
jest.mock("@/lib/supabaseServer", () => ({
  getServiceClient: () => ({
    from: (table: string) => {
      if (table === "events") return {
        select: () => ({ eq: async () => mockOwned }),
        delete: () => ({ eq: () => ({ eq: async () => { calls.push("event"); return { error: null }; } }) }),
      };
      if (table === "event_members") return { select: () => ({ in: () => ({ neq: () => ({ eq: () => ({ limit: async () => mockPartners }) }) }) }) };
      return { update: () => ({ eq: async () => { calls.push(`detach:${table}`); return { error: mockDetachError }; } }) };
    },
    auth: { admin: { deleteUser: (...args: unknown[]) => { calls.push("user"); return mockDeleteUser(...args); } } },
  }),
}));

import { deleteAccountData } from "./accountDeletion";

describe("deleteAccountData", () => {
  beforeEach(() => {
    calls.length = 0;
    jest.clearAllMocks();
    mockOwned = { data: [{ id: "e1" }], error: null };
    mockPartners = { data: [], error: null };
    mockDetachError = null;
    mockDocs.mockResolvedValue(true);
    mockPhotos.mockResolvedValue(true);
    mockShowcase.mockResolvedValue(true);
    mockGallery.mockResolvedValue(true);
    mockDeleteUser.mockResolvedValue({ error: null });
  });

  it("removes files, photos and the celebration before the login", async () => {
    await expect(deleteAccountData("u1")).resolves.toBe("deleted");
    expect(calls).toEqual(["docs", "photos", "event", "detach:musica_cerimonia", "detach:musica_ricevimento", "detach:wedding_planners", "showcase", "gallery", "user"]);
    expect(mockDeleteUser).toHaveBeenCalledWith("u1");
  });

  it("leaves a celebration shared with a partner for a person to decide", async () => {
    mockPartners = { data: [{ event_id: "e1" }], error: null };
    await expect(deleteAccountData("u1")).resolves.toBe("shared_event");
    expect(calls).toEqual([]);
  });

  it("keeps the account when a photo file cannot be removed", async () => {
    mockPhotos.mockResolvedValue(false);
    await expect(deleteAccountData("u1")).resolves.toBe("pending");
    expect(calls).not.toContain("event");
    expect(calls).not.toContain("user");
  });

  it("keeps the account when a carousel photo cannot be removed", async () => {
    mockShowcase.mockResolvedValue(false);
    await expect(deleteAccountData("u1")).resolves.toBe("pending");
    expect(calls).not.toContain("user");
  });

  it("keeps the account when a gallery photo cannot be removed", async () => {
    mockGallery.mockResolvedValue(false);
    await expect(deleteAccountData("u1")).resolves.toBe("pending");
    expect(calls).not.toContain("user");
  });

  it("tolerates catalog tables that do not exist", async () => {
    mockDetachError = { code: "PGRST205" };
    await expect(deleteAccountData("u1")).resolves.toBe("deleted");
  });

  it("keeps the request pending when the login cannot be removed", async () => {
    mockDeleteUser.mockResolvedValue({ error: { status: 500 } });
    await expect(deleteAccountData("u1")).resolves.toBe("pending");
  });
});
