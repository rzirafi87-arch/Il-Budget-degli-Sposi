jest.mock("@/lib/supabaseServer", () => ({ getServiceClient: jest.fn() }));
import { cleanCaption, GALLERY_HARD_CAP, GALLERY_LIMITS, parseVideoUrl } from "./catalogGallery";

describe("galleria delle schede a pagamento", () => {
  it("gives more photos and videos to higher plans, within the database cap", () => {
    expect(GALLERY_LIMITS.base.photos).toBeLessThan(GALLERY_LIMITS.premium.photos);
    expect(GALLERY_LIMITS.premium.photos).toBeLessThan(GALLERY_LIMITS.premium_plus.photos);
    expect(GALLERY_LIMITS.base.videos).toBeLessThan(GALLERY_LIMITS.premium.videos);
    expect(GALLERY_LIMITS.premium.videos).toBeLessThan(GALLERY_LIMITS.premium_plus.videos);
    expect(GALLERY_LIMITS.premium_plus).toEqual(GALLERY_HARD_CAP);
  });

  it.each([
    ["https://www.youtube.com/watch?v=dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["youtube.com/watch?v=dQw4w9WgXcQ&t=10", "dQw4w9WgXcQ"],
    ["https://youtu.be/dQw4w9WgXcQ?si=abc", "dQw4w9WgXcQ"],
    ["https://m.youtube.com/shorts/dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["https://www.youtube.com/embed/dQw4w9WgXcQ", "dQw4w9WgXcQ"],
  ])("accepts the YouTube link %s", (link, id) => {
    expect(parseVideoUrl(link)).toEqual({
      provider: "youtube", id,
      embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
      watchUrl: `https://www.youtube.com/watch?v=${id}`,
    });
  });

  it("accepts Vimeo links", () => {
    expect(parseVideoUrl("https://vimeo.com/76979871")?.embedUrl).toBe("https://player.vimeo.com/video/76979871");
    expect(parseVideoUrl("https://player.vimeo.com/video/76979871")?.id).toBe("76979871");
  });

  it.each([
    "", "ciao", "javascript:alert(1)", "https://evil.example/watch?v=dQw4w9WgXcQ",
    "https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ", "https://www.youtube.com/watch?v=short",
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ\"onload=", "https://vimeo.com/channels/staff", 42,
  ])("refuses %p", (link) => {
    expect(parseVideoUrl(link)).toBeNull();
  });

  it("cleans captions", () => {
    expect(cleanCaption("  Sala  \u0007")).toBe("Sala");
    expect(cleanCaption("x".repeat(100))).toHaveLength(80);
    expect(cleanCaption("   ")).toBeNull();
    expect(cleanCaption(null)).toBeNull();
  });
});
