"use client";

import { locales } from "@/i18n/config";
import { eventThemeCss, eventThemeSlug } from "@/lib/eventThemes";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/** Pages that keep the neutral BudgetEvento look whatever event was chosen last. */
const NEUTRAL_PREFIXES = ["/select-event-type", "/select-event", "/select-language", "/select-country", "/welcome", "/auth", "/wizard"];

export function isNeutralThemePath(pathname: string | null): boolean {
  const segments = (pathname || "/").split("/").filter(Boolean);
  if (segments.length && locales.includes(segments[0] as (typeof locales)[number])) segments.shift();
  const path = `/${segments.join("/")}`;
  return path === "/" || NEUTRAL_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

function storedEventType(): string | null {
  try {
    return localStorage.getItem("eventType") || document.cookie.match(/(?:^|; )eventType=([^;]+)/)?.[1] || null;
  } catch {
    return null;
  }
}

/**
 * Writes the chosen event's colours as CSS variables.
 * `fixed` is used by a page that knows its event (e.g. the celebrations page);
 * otherwise the style follows the event saved in the browser, as the rest of the app does.
 */
export default function EventThemeStyle({ initialType, fixed = false }: { initialType?: string | null; fixed?: boolean }) {
  const pathname = usePathname();
  const [followed, setFollowed] = useState<string | null>(initialType ?? null);

  useEffect(() => {
    if (fixed) return;
    const timer = window.setTimeout(() => setFollowed(storedEventType()), 0);
    const onStorage = (event: StorageEvent) => { if (event.key === "eventType") setFollowed(event.newValue); };
    window.addEventListener("storage", onStorage);
    return () => { window.clearTimeout(timer); window.removeEventListener("storage", onStorage); };
  }, [fixed, pathname]);

  const slug = fixed ? eventThemeSlug(initialType) : isNeutralThemePath(pathname) ? null : eventThemeSlug(followed);
  return <style data-event-theme={slug || "none"} dangerouslySetInnerHTML={{ __html: eventThemeCss(slug) }} />;
}
