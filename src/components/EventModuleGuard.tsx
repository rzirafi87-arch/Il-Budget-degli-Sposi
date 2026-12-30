"use client";

import { LoadingState } from "@/components/ui/LoadingState";
import { eventDestination } from "@/lib/eventDestination";
import { isCelebrationType } from "@/features/events/celebrations/model";
import { usePrivateEventPreview } from "@/components/PrivateEventPreview";
import { getOnboardingStatus } from "@/lib/onboardingClient";
import {
  getEventTypeCapability,
  isModuleEnabled,
  moduleForPath,
  normalizeEventType,
} from "@/lib/eventTypeCapabilities";
import { locales } from "@/i18n/config";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";

const UNGUARDED_PREFIXES = [
  "/auth",
  "/welcome",
  "/wizard",
  "/select-language",
  "/select-country",
  "/select-event-type",
  "/coming-soon",
];

const COMING_SOON_EVENT_ROUTE_PREFIXES = [
  "/baby-shower",
  "/birthday",
  "/cresima",
  "/engagement-party",
  "/laurea",
  "/pensione",
] as const;

function normalizePathname(pathname: string | null): string {
  if (!pathname) return "/";
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length && locales.includes(segments[0] as (typeof locales)[number])) {
    segments.shift();
  }
  return `/${segments.join("/")}` || "/";
}

export default function EventModuleGuard({ children }: { children: ReactNode }) {
  const celebrationPreview = usePrivateEventPreview();
  const pathname = usePathname();
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("runtimeUi.routing");
  const normalizedPath = useMemo(() => normalizePathname(pathname), [pathname]);
  const routeModule = useMemo(() => moduleForPath(normalizedPath), [normalizedPath]);
  const isLegacyComingSoonRoute = COMING_SOON_EVENT_ROUTE_PREFIXES.some(
    (prefix) => normalizedPath === prefix || normalizedPath.startsWith(`${prefix}/`)
  );
  const isUnguarded =
    !isLegacyComingSoonRoute &&
    (normalizedPath === "/" ||
      UNGUARDED_PREFIXES.some((prefix) => normalizedPath.startsWith(prefix)) ||
      !routeModule);
  const [verifiedPath, setVerifiedPath] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    if (isLegacyComingSoonRoute) {
      router.replace(`/${locale}/coming-soon`);
      return () => {
        active = false;
      };
    }

    if (isUnguarded || !routeModule) {
      return () => {
        active = false;
      };
    }

    void (async () => {
      try {
        const status = await getOnboardingStatus();
        if (!active) return;

        if (status.kind === "anonymous") {
          router.replace(`/${locale}/auth`);
          return;
        }
        if (status.kind === "needs-onboarding") {
          router.replace(`/${locale}/select-event-type`);
          return;
        }
        if (status.kind === "needs-event-selection") {
          router.replace(`/${locale}/select-event`);
          return;
        }

        const eventType = normalizeEventType(status.event.event_type);
        if (celebrationPreview && isCelebrationType(eventType)) {
          router.replace(eventDestination(locale, { eventType, eventId: status.event.id }, { celebrationPreview }));
          return;
        }
        if (eventType === "baptism" && routeModule === "dashboard") {
          router.replace(eventDestination(locale, { eventType, eventId: status.event.id }));
          return;
        }
        const capability = getEventTypeCapability(eventType);
        try {
          localStorage.setItem("eventType", eventType);
          document.cookie = `eventType=${eventType}; Path=/; Max-Age=15552000; SameSite=Lax`;
          window.dispatchEvent(new CustomEvent("event-type-resolved", { detail: eventType }));
        } catch {
          // The authoritative DB value remains available in this execution.
        }

        const baptismPreview = eventType === "baptism" && isModuleEnabled(eventType, routeModule, { legacy: true });
        if (!baptismPreview && (capability.availabilityStatus !== "READY" || !isModuleEnabled(eventType, routeModule))) {
          router.replace(`/${locale}/coming-soon?legacy=1`);
          return;
        }

        setVerifiedPath(normalizedPath);
      } catch {
        if (!active) return;
        router.replace(`/${locale}/auth`);
      }
    })();

    return () => {
      active = false;
    };
  }, [celebrationPreview, isLegacyComingSoonRoute, isUnguarded, locale, normalizedPath, routeModule, router]);

  if (isUnguarded) {
    return <>{children}</>;
  }

  if (isLegacyComingSoonRoute || !routeModule || verifiedPath !== normalizedPath) {
    return <LoadingState label={t("checkingModule")} cards={2} />;
  }

  return <>{children}</>;
}
