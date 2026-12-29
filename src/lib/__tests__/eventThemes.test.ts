import { celebrationTypes } from "@/features/events/celebrations/model";
import { EVENT_THEMES, eventThemeCss, eventThemeSlug } from "@/lib/eventThemes";

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

describe("event themes", () => {
  it("covers every celebration plus wedding, baptism and the 18th", () => {
    for (const type of [...celebrationTypes, "wedding", "baptism", "eighteenth"]) expect(EVENT_THEMES[type]).toBeDefined();
  });

  it.each(Object.entries(EVENT_THEMES))("%s keeps readable text", (_slug, theme) => {
    expect(contrast(theme.primary, "#ffffff")).toBeGreaterThanOrEqual(4.5);
    expect(contrast(theme.primary, theme.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#211b18", theme.background)).toBeGreaterThanOrEqual(12);
  });

  it("normalises saved values and ignores unknown ones", () => {
    expect(eventThemeSlug("WEDDING")).toBe("wedding");
    expect(eventThemeSlug("birthday")).toBe("birthday");
    expect(eventThemeSlug("bachelor%2Dparty")).toBe("bachelor-party");
    expect(eventThemeSlug("unknown")).toBeNull();
    expect(eventThemeSlug(null)).toBeNull();
    expect(eventThemeCss(null)).toBe("");
  });

  it("only writes colours, never markup", () => {
    for (const slug of Object.keys(EVENT_THEMES)) expect(eventThemeCss(slug)).not.toMatch(/[<>]/);
  });

  it("keeps the wedding palette identical to the app default", () => {
    expect(eventThemeCss("wedding")).toContain("--accent-sage-600:#456f5c");
    expect(eventThemeCss("wedding")).toContain("--background:#f7f4ef");
  });
});
