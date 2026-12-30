"use client";

import { useEffect, useSyncExternalStore } from "react";

// Detail pages (a supplier, a location) know the readable name of the record
// in their URL; the breadcrumb only sees the id. Pages publish the name here.
const titles = new Map<string, string>();
const listeners = new Set<() => void>();

function emit() { listeners.forEach((listener) => listener()); }
function subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }

export function useBreadcrumbTitles(pathname: string): string | undefined {
  return useSyncExternalStore(subscribe, () => titles.get(pathname), () => undefined);
}

/** Shows `title` instead of the id in the breadcrumb of the current page. */
export function useBreadcrumbTitle(pathname: string, title: string | null | undefined) {
  useEffect(() => {
    if (!pathname || !title) return;
    titles.set(pathname, title);
    emit();
    return () => { titles.delete(pathname); emit(); };
  }, [pathname, title]);
}

/** True for URL segments that are record ids rather than page names. */
export function isRecordIdSegment(segment: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(segment) || /^\d+$/.test(segment);
}

/** Country name in the page language, e.g. "it" -> "Italia". */
export function countryDisplayName(code: string | null | undefined, locale: string) {
  if (!code) return "";
  if (!/^[a-z]{2}$/i.test(code)) return code;
  try { return new Intl.DisplayNames([locale], { type: "region" }).of(code.toUpperCase()) || code; } catch { return code; }
}
