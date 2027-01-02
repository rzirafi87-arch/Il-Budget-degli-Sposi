"use client";

import { useLocale } from "next-intl";
import { useSyncExternalStore } from "react";
import { getPageImageAlts, getPageImages } from "@/lib/pageImages";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}
function readEventType() {
  try { return window.localStorage.getItem("eventType"); } catch { return null; }
}

/**
 * Carousel images of a page for the event being planned (the "eventType" the app keeps in the browser):
 * its photos when it has them, otherwise `fallback` (the page's drawings or the caller's images).
 */
export function useEventPageImages(page: string, fallback: string[]): { images: string[]; alts?: string[] } {
  const locale = useLocale();
  const eventType = useSyncExternalStore(subscribe, readEventType, () => null);
  const alts = getPageImageAlts(page, locale, eventType);
  return alts ? { images: getPageImages(page, undefined, eventType), alts } : { images: fallback };
}
