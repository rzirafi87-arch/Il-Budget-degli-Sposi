/** @jest-environment node */
const calls: string[] = [];
const mockList = jest.fn();
const mockRemove = jest.fn();
const mockUpdateEq = jest.fn();
const mockDeleteEq = jest.fn();

jest.mock("@/lib/supabaseServer", () => ({
  getServiceClient: () => ({
    from: (table: string) => ({
      update: () => ({ eq: (...args: unknown[]) => { calls.push(`pause:${table}`); return mockUpdateEq(...args); } }),
      delete: () => ({ eq: (...args: unknown[]) => { calls.push(`rows:${table}`); return mockDeleteEq(...args); } }),
    }),
    storage: { from: () => ({ list: (...args: unknown[]) => mockList(...args), remove: (paths: string[]) => { calls.push("files"); return mockRemove(paths); } }) },
  }),
}));

import { cleanupEventPhotos } from "./eventPhotoCleanup";

const eventId = "16000000-0000-4000-8000-000000000001";

describe("cleanupEventPhotos", () => {
  beforeEach(() => {
    calls.length = 0;
    jest.clearAllMocks();
    mockUpdateEq.mockResolvedValue({ error: null });
    mockDeleteEq.mockResolvedValue({ error: null });
    mockRemove.mockResolvedValue({ error: null });
  });

  it("pauses the link, removes the files, then the rows", async () => {
    mockList
      .mockResolvedValueOnce({ data: [{ id: "1", name: "a.jpg" }, { id: "2", name: "b.jpg" }], error: null })
      .mockResolvedValueOnce({ data: [], error: null });
    await expect(cleanupEventPhotos(eventId)).resolves.toBe(true);
    expect(mockRemove).toHaveBeenCalledWith([`${eventId}/a.jpg`, `${eventId}/b.jpg`]);
    expect(calls).toEqual(["pause:event_photo_links", "files", "rows:event_photos"]);
  });

  it("reports pending work when a file cannot be removed", async () => {
    mockList.mockResolvedValue({ data: [{ id: "1", name: "a.jpg" }], error: null });
    mockRemove.mockResolvedValue({ error: { message: "storage down" } });
    await expect(cleanupEventPhotos(eventId)).resolves.toBe(false);
    expect(mockDeleteEq).not.toHaveBeenCalled();
  });

  it("reports pending work when files are still listed afterwards", async () => {
    mockList
      .mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: [{ id: "late", name: "late.jpg" }], error: null });
    await expect(cleanupEventPhotos(eventId)).resolves.toBe(false);
  });

  it("has nothing to clean where the photo tables were never installed", async () => {
    mockUpdateEq.mockResolvedValue({ error: { code: "PGRST205", message: "relation not found" } });
    await expect(cleanupEventPhotos(eventId)).resolves.toBe(true);
    expect(mockList).not.toHaveBeenCalled();
  });

  it("keeps the event when pausing the link fails for another reason", async () => {
    mockUpdateEq.mockResolvedValue({ error: { code: "57014", message: "timeout" } });
    await expect(cleanupEventPhotos(eventId)).resolves.toBe(false);
  });
});
