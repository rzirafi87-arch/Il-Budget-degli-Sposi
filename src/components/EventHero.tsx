import { BRAND_NAME } from "@/config/brand";
import { BrandLogo } from "@/components/BrandLogo";
import { EVENT_THEMES, eventThemeSlug } from "@/lib/eventThemes";

/**
 * Title band of an event page. Its look follows the event's mood:
 * calm = white card with a thin colour mark, balanced = solid colour, dynamic = two-tone with floating shapes.
 */
export default function EventHero({ title, eventType }: { title: string; eventType?: string | null }) {
  const slug = eventThemeSlug(eventType);
  const mood = (slug && EVENT_THEMES[slug]?.mood) || "calm";
  return (
    <div className="event-hero" data-mood={mood}>
      {mood === "dynamic" && (
        <>
          <span aria-hidden="true" className="event-hero__shape event-hero__shape--one" />
          <span aria-hidden="true" className="event-hero__shape event-hero__shape--two" />
          <span aria-hidden="true" className="event-hero__shape event-hero__shape--three" />
        </>
      )}
      {/* On a coloured band the logo uses the hero colours from eventThemes.ts, otherwise "mio" and the slice would vanish. */}
      {mood === "calm" ? (
        <BrandLogo className="event-hero__logo" title={BRAND_NAME} />
      ) : (
        <BrandLogo className="event-hero__logo" title={BRAND_NAME} accentColor="var(--event-logo-hero, #ffffff)" inkColor="var(--event-logo-hero-ink, #ffffff)" />
      )}
      <h1 className="event-hero__title">{title}</h1>
    </div>
  );
}
