/**
 * Colours and atmosphere for each kind of event (proposal approved by Rocco on 29 Dec 2026).
 * The app keeps one layout; only CSS variables change. Every primary colour keeps
 * white text at 4.5:1 or more, and the event background stays light so body text keeps its contrast.
 */
import { normalizeEventType } from "@/lib/eventTypeCapabilities";

export type EventMood = "calm" | "balanced" | "dynamic";
export type EventTheme = { mood: EventMood; primary: string; accent: string; background: string };

const t = (mood: EventMood, primary: string, accent: string, background: string): EventTheme => ({ mood, primary, accent, background });

export const EVENT_THEMES: Record<string, EventTheme> = {
  // Romantico ed elegante
  wedding: t("calm", "#456f5c", "#c08a8a", "#f7f4ef"),
  anniversary: t("calm", "#7a3b48", "#b98748", "#f8f1ee"),
  "engagement-party": t("calm", "#a4566a", "#d9a48f", "#fbf3f3"),
  proposal: t("calm", "#8a4a66", "#c9a35b", "#faf2f5"),
  // Spirituale e luminoso
  baptism: t("calm", "#3f6f91", "#c9a35b", "#f3f7fa"),
  communion: t("calm", "#7d6535", "#7a9cb8", "#faf7ef"),
  confirmation: t("calm", "#5e4f86", "#c9a35b", "#f6f4fa"),
  "bar-mitzvah": t("calm", "#2c5a87", "#c9a35b", "#f3f6fa"),
  // Tenero e dolce
  "baby-shower": t("calm", "#3a746b", "#e8b4a0", "#f2f8f6"),
  "gender-reveal": t("calm", "#a8506f", "#4f86b8", "#f7f5fa"),
  // Traguardi
  graduation: t("balanced", "#a11d21", "#2f6b3a", "#fbf6f2"),
  fifty: t("balanced", "#a35a0b", "#3b3a36", "#fdf8ef"),
  retirement: t("balanced", "#36667f", "#c9a35b", "#f4f7f6"),
  // Festa ed energia
  birthday: t("dynamic", "#c2185b", "#ff9f1c", "#fff6f9"),
  eighteenth: t("dynamic", "#6d28d9", "#ec4899", "#f7f3ff"),
  "bachelor-party": t("dynamic", "#c2410c", "#0f766e", "#fff7f0"),
  "bachelorette-party": t("dynamic", "#be185d", "#f59e0b", "#fff4f8"),
  quinceanera: t("dynamic", "#a21caf", "#f59e0b", "#fdf4ff"),
  "club-night": t("dynamic", "#7c3aed", "#22d3ee", "#f6f3ff"),
  concert: t("dynamic", "#c81e1e", "#facc15", "#fdf5f4"),
  // Avventura e sapori
  "friends-trip": t("dynamic", "#0369a1", "#f97362", "#f0f8fd"),
  "food-festival": t("dynamic", "#b4410f", "#4d7c0f", "#fdf6ef"),
  "historical-reenactment": t("dynamic", "#6f4320", "#a11d21", "#f7f1e8"),
  // Professionale e istituzionale
  corporate: t("calm", "#1f3a5f", "#3fa7a0", "#f5f7fa"),
  "charity-gala": t("calm", "#1c1917", "#b08d57", "#f8f5ef"),
  "municipal-event": t("calm", "#24538a", "#2f7d4f", "#f4f6fa"),
  fair: t("calm", "#0e7490", "#f59e0b", "#f1f8fa"),
};

/** Line under the ILMIOBUDGET logo, in Italian. Other languages use the event's name. */
export const EVENT_SUBTITLES_IT: Record<string, string> = {
  wedding: "Il Budget degli Sposi",
  anniversary: "Il budget del vostro anniversario",
  "engagement-party": "Il budget del fidanzamento",
  proposal: "Il budget della proposta",
  baptism: "Il budget del Battesimo",
  communion: "Il budget della Prima Comunione",
  confirmation: "Il budget della Cresima",
  "bar-mitzvah": "Il budget del Bar/Bat Mitzvah",
  "baby-shower": "Il budget del baby shower",
  "gender-reveal": "Il budget del gender reveal",
  graduation: "Il budget della tua laurea",
  fifty: "Il budget dei tuoi 50 anni",
  retirement: "Il budget della festa di pensione",
  birthday: "Il budget del tuo compleanno",
  eighteenth: "Il budget dei tuoi 18 anni",
  "bachelor-party": "Il budget dell'addio al celibato",
  "bachelorette-party": "Il budget dell'addio al nubilato",
  quinceanera: "Il budget della Quinceañera",
  "club-night": "Il budget della serata",
  concert: "Il budget del concerto",
  "friends-trip": "Il budget del viaggio",
  "food-festival": "Il budget della sagra",
  "historical-reenactment": "Il budget della rievocazione",
  corporate: "Il budget dell'evento aziendale",
  "charity-gala": "Il budget del gala",
  "municipal-event": "Il budget dell'evento del Comune",
  fair: "Il budget della fiera",
};

export function eventThemeSlug(value: string | null | undefined): string | null {
  if (!value) return null;
  let decoded = value;
  try { decoded = decodeURIComponent(value); } catch { /* keep raw */ }
  const slug = normalizeEventType(decoded);
  return EVENT_THEMES[slug] ? slug : null;
}

const MOOD_VARS: Record<EventMood, string> = {
  calm: "--event-heading-font:var(--font-serif);--event-heading-weight:600;--event-heading-tracking:0;--event-radius:18px;--event-button-radius:12px;",
  balanced: "--event-heading-font:var(--font-display);--event-heading-weight:700;--event-heading-tracking:-0.01em;--event-radius:18px;--event-button-radius:12px;",
  dynamic: "--event-heading-font:var(--font-display);--event-heading-weight:800;--event-heading-tracking:-0.02em;--event-radius:24px;--event-button-radius:999px;",
};

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrastRatio(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
const LOGO_INK = "#1b2330";

/**
 * Colours of the ILMIOBUDGET logo inside one event ("mio" and the slice).
 * - logo: on light pages; the primary, or the accent when the primary is too close to the logo's dark ink.
 * - mark: slice of the app icon (dark tile); lightened when it would not stand out.
 * - hero / heroInk: on the coloured band of balanced and dynamic events; the accent when it stands out
 *   from the band, otherwise "mio" in white and the rest of the word in softer white.
 */
export function eventLogoColors(theme: EventTheme) {
  const { primary: p, accent: a } = theme;
  const logo = contrastRatio(p, LOGO_INK) < 1.5 ? a : p;
  const mark = contrastRatio(logo, LOGO_INK) < 2 ? `color-mix(in srgb, ${logo} 65%, #ffffff)` : logo;
  const accentOnBand = contrastRatio(a, p) >= 2.5;
  return { logo, mark, hero: accentOnBand ? a : "#ffffff", heroInk: accentOnBand ? "#ffffff" : "rgba(255,255,255,0.62)" };
}

/** CSS for one event. Colours apply to the light theme only; the dark theme keeps its own palette. */
export function eventThemeCss(slug: string | null): string {
  const theme = slug ? EVENT_THEMES[slug] : null;
  if (!theme) return "";
  const { primary: p, accent: a, background: bg, mood } = theme;
  // Solid colour behind the text; the accent appears only as shapes (see .event-hero in globals.css).
  const hero = mood === "calm" ? "var(--surface-primary)" : p;
  const heroFg = mood === "calm" ? "var(--text-primary)" : "#ffffff";
  // Page titles (PageHeader on every app page) follow the same mood as the event band.
  const header = mood === "calm"
    ? `--event-header-bg:var(--surface-primary);--event-header-fg:var(--text-primary);--event-header-muted:var(--text-muted);--event-header-eyebrow:var(--accent-sage-700);--event-header-mark:inset 0 4px 0 ${p};`
    : `--event-header-bg:${mood === "dynamic" ? `radial-gradient(circle at calc(100% + 1.75rem) -1.75rem, ${a} 0 5.25rem, transparent 5.3rem), ${p}` : p};--event-header-fg:#ffffff;--event-header-muted:rgba(255,255,255,0.9);--event-header-eyebrow:rgba(255,255,255,0.92);--event-header-mark:${mood === "balanced" ? `inset 0 -6px 0 ${a}` : "none"};--event-header-border:transparent;--event-header-chip-bg:rgba(255,255,255,0.18);--event-header-chip-fg:#ffffff;--event-header-action-bg:#ffffff;--event-header-action-fg:${p};--event-header-pad-right:${mood === "dynamic" ? "5.5rem" : "1.5rem"};`;
  const logo = eventLogoColors(theme);
  const logoVars = `--event-logo:${logo.logo};--event-logo-mark:${logo.mark};--event-logo-hero:${logo.hero};--event-logo-hero-ink:${logo.heroInk};`;
  const base = `:root{--event-primary:${p};--event-accent:${a};${logoVars}--event-hero-bg:${hero};--event-hero-fg:${heroFg};${MOOD_VARS[mood]}${header}}`;
  // The wedding palette is the app's hand-tuned default (globals.css): written out so it
  // also wins over another event's style earlier on the page.
  if (slug === "wedding") return base + WEDDING_DEFAULTS;
  return [
    base,
    `:root:not([data-theme="dark"]){`,
    `--background:${bg};`,
    `--surface-elevated:color-mix(in srgb, ${bg} 45%, #ffffff);`,
    `--surface-muted:color-mix(in srgb, ${p} 6%, ${bg});`,
    `--surface-highlight:color-mix(in srgb, ${p} 11%, ${bg});`,
    `--border-soft:color-mix(in srgb, ${p} 16%, #e4ddd5);`,
    `--accent-sage-700:color-mix(in srgb, ${p} 82%, #000000);`,
    `--accent-sage-600:${p};`,
    `--accent-sage-500:color-mix(in srgb, ${p} 85%, #ffffff);`,
    `--accent-sage-200:color-mix(in srgb, ${p} 15%, #ffffff);`,
    `--color-sage:${p};`,
    `--color-sage-light:color-mix(in srgb, ${p} 55%, #ffffff);`,
    `--accent:${a};`,
    `}`,
    // Dark theme: keep its dark surfaces, but buttons and focus rings take the event colour.
    `:root[data-theme="dark"]{--primary:color-mix(in srgb, ${p} 85%, #111111);--ring:color-mix(in srgb, ${p} 55%, #ffffff);}`,
  ].join("");
}

const WEDDING_DEFAULTS = [
  `:root:not([data-theme="dark"]){`,
  "--background:#f7f4ef;--surface-elevated:#fcfaf7;--surface-muted:#f0ece6;--surface-highlight:#f6eee8;--border-soft:#e1d9d0;",
  "--accent-sage-700:#355b4a;--accent-sage-600:#456f5c;--accent-sage-500:#5a836f;--accent-sage-200:#dce9e1;",
  "--color-sage:#456f5c;--color-sage-light:#8fb49b;--accent:#b69a6a;",
  "}",
].join("");
