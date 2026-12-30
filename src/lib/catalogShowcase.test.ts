/** @jest-environment node */
jest.mock("@/lib/supabaseServer", () => ({ getServiceClient: () => ({}) }));
import { activeTier, buildShowcaseSlides, safeExternalUrl, type ShowcaseRow } from "./catalogShowcase";

const row = (entity: string, tier: number, zone: number, photo: number, extra: Partial<ShowcaseRow> = {}): ShowcaseRow => ({
  photo_id: `${entity}-${photo}`, object_path: `supplier/${entity}/${photo}.jpg`, caption: null, entity_type: "supplier", entity_id: entity,
  name: entity.toUpperCase(), city: "Agrigento", province: "AG", region: "Sicilia", website: null, tier_rank: tier, zone_rank: zone, photo_rank: photo, ...extra,
});
const url = (path: string) => `https://cdn.test/${path}`;

describe("buildShowcaseSlides", () => {
  it("gives a higher plan more passages: one photo per listing per round", () => {
    const rows = [row("plus", 3, 1, 1), row("plus", 3, 1, 2), row("plus", 3, 1, 3), row("base", 1, 1, 1)];
    const slides = buildShowcaseSlides(rows, url, () => 0.5);
    expect(slides.map((s) => s.id)).toEqual(["plus-1", "base-1", "plus-2", "plus-3"]);
    expect(slides.filter((s) => s.name === "PLUS")).toHaveLength(3);
  });

  it("puts listings of the same province before the rest of the region", () => {
    const slides = buildShowcaseSlides([row("region", 3, 1, 1), row("province", 1, 2, 1)], url, () => 0.9);
    expect(slides[0].name).toBe("PROVINCE");
  });

  it("weights the first place by plan without fixing it", () => {
    const values = [0.2, 0.9];
    const first = buildShowcaseSlides([row("plus", 3, 1, 1), row("base", 1, 1, 1)], url, () => values.shift() ?? 0.5)[0];
    // 0.2^(1/3) = 0.58 < 0.9: the Base listing can still open the carousel.
    expect(first.name).toBe("BASE");
  });

  it("stops at the slide limit and builds public links", () => {
    const rows = Array.from({ length: 20 }, (_, i) => row(`s${i}`, 1, 0, 1, { website: "esempio.it" }));
    const slides = buildShowcaseSlides(rows, url, () => 0.5, 12);
    expect(slides).toHaveLength(12);
    expect(slides[0].src).toMatch(/^https:\/\/cdn\.test\/supplier\//);
    expect(slides[0].href).toBe("https://esempio.it/");
  });

  it("returns nothing without paid photos", () => {
    expect(buildShowcaseSlides([], url)).toEqual([]);
  });
});

describe("activeTier", () => {
  const now = Date.parse("2026-12-30T12:00:00Z");
  it("accepts only paid plans that have not expired", () => {
    expect(activeTier({ subscription_tier: "premium", subscription_expires_at: "2027-01-30T00:00:00Z" }, now)).toBe("premium");
    expect(activeTier({ subscription_tier: "premium", subscription_expires_at: "2026-12-01T00:00:00Z" }, now)).toBeNull();
    expect(activeTier({ subscription_tier: "free", subscription_expires_at: "2027-01-30T00:00:00Z" }, now)).toBeNull();
    expect(activeTier({ subscription_tier: "base", subscription_expires_at: null }, now)).toBeNull();
  });
});

describe("safeExternalUrl", () => {
  it("keeps web links and drops anything else", () => {
    expect(safeExternalUrl("https://villa.it")).toBe("https://villa.it/");
    expect(safeExternalUrl("javascript:alert(1)")).toBeNull();
    expect(safeExternalUrl("")).toBeNull();
  });
});
