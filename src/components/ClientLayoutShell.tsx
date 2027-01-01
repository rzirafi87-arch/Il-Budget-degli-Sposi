"use client";

import { BRAND_NAME, WEDDING_SUBTITLE } from "@/config/brand";
import { BrandLogo, BrandMark } from "@/components/BrandLogo";
import Background from "@/components/Background";
import Breadcrumbs from "@/components/Breadcrumbs";
import DynamicHeader from "@/components/DynamicHeader";
import Footer from "@/components/Footer";
import NavTabs from "@/components/NavTabs";
import QuickSettings from "@/components/QuickSettings";
import { ToastProvider } from "@/components/ToastProvider";
import { locales } from "@/i18n/config";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Lightbulb, MessageCircle, Settings } from "lucide-react";
import { buttonClasses } from "@/components/ui/AppButton";
import UserMenu from "@/components/UserMenu";
import EventNavigation from "@/components/EventNavigation";
import { EVENT_SUBTITLES_IT, eventThemeSlug } from "@/lib/eventThemes";
import { eventLabel } from "@/features/events/celebrations/navigationCopy";

export default function ClientLayoutShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const locale = useLocale();
  const t = useTranslations("runtimeUi.shared");

  const normalizedPath = (() => {
    if (!pathname) return "/";
    const segments = pathname.split("/").filter(Boolean);
    if (segments.length === 0) return "/";
    if (locales.includes(segments[0] as (typeof locales)[number])) {
      segments.shift();
    }
    return `/${segments.join("/")}` || "/";
  })();

  const isSaveTheDate = normalizedPath.startsWith("/save-the-date");
  const isPublicHome = normalizedPath === "/";
  const isOnboarding =
    normalizedPath.startsWith("/select-language") ||
    normalizedPath.startsWith("/select-country") ||
    normalizedPath.startsWith("/select-event-type") ||
    normalizedPath === "/wizard" ||
    normalizedPath === "/auth" ||
    normalizedPath === "/welcome";

  const [eventType, setEventType] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  // The line under the logo names the chosen event (the wedding keeps "Il Budget degli Sposi").
  const themeSlug = eventThemeSlug(eventType);
  const subtitle = themeSlug === "wedding" ? WEDDING_SUBTITLE
    : themeSlug ? (locale === "it" ? EVENT_SUBTITLES_IT[themeSlug] : eventLabel(locale, themeSlug)) : null;

  const showHeader = mounted && !isOnboarding && (
    eventType === "wedding" ||
    eventType === "baptism" ||
    eventType === "eighteenth" ||
    eventType === "confirmation" ||
    eventType === "communion" ||
    normalizedPath.startsWith("/dashboard") ||
    normalizedPath.startsWith("/laurea")
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const cookieEvt = document.cookie.match(/(?:^|; )eventType=([^;]+)/)?.[1];
        const lsEvt = localStorage.getItem("eventType");
        // Same order as EventThemeStyle: the last event chosen in this browser wins over an older cookie.
        setEventType(lsEvt || cookieEvt || "wedding");
      } catch {}
      setMounted(true);
    }, 0);

    const onStorage = (e: StorageEvent) => {
      if (e.key === "eventType") setEventType(e.newValue);
    };
    window.addEventListener("storage", onStorage);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
    document.documentElement.dataset.runtimeLocale = locale;
    try {
      localStorage.setItem("language", locale);
    } catch {}
    try {
      const cookieMatch = document.cookie.match(/(?:^|; )language=([^;]+)/)?.[1];
      if (cookieMatch !== locale) {
        document.cookie = `language=${locale}; Max-Age=31536000; Path=/; SameSite=Lax`;
      }
    } catch {}
  }, [locale]);

  if (isPublicHome || normalizedPath === "/anteprima/battesimo-vittoria" || normalizedPath === "/battesimo" || normalizedPath === "/anteprima/feste" || normalizedPath.startsWith("/evento/")) {
    return <ToastProvider>{normalizedPath === "/battesimo" && <EventNavigation />}{children}</ToastProvider>;
  }

  return (
    <ToastProvider>
      {showHeader ? (
        <header className="sticky top-0 z-50 border-b border-border bg-bg/94 shadow-soft-sm backdrop-blur-xl dark:bg-secondary/95">
          <DynamicHeader />
          <div>
            <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
              <div className="mb-3 flex items-center justify-between gap-3">
                <Link href={`/${locale}/dashboard`} className="group flex min-h-11 min-w-0 items-center gap-3 rounded-xl pr-2 focus-ring-sage">
                  <BrandMark className="h-10 w-10 shrink-0 sm:hidden" />
                  <span className="hidden min-w-0 flex-col sm:flex">
                    <BrandLogo className="h-7 w-auto text-fg" title={BRAND_NAME} />
                    {subtitle && (
                      <span className="mt-1 truncate text-xs font-semibold text-muted-fg">{subtitle}</span>
                    )}
                  </span>
                  <span className="sr-only sm:hidden">{BRAND_NAME}</span>
                  {subtitle && <span className="min-w-0 text-sm font-semibold leading-tight text-fg line-clamp-2 sm:hidden">{subtitle}</span>}
                </Link>
                <div className="flex min-w-0 shrink-0 items-center gap-1.5 text-sm text-muted-fg">
                  {!isSaveTheDate && (
                    <>
                      <UserMenu />
                      <span className="hidden xl:contents">
                        <Link
                          className={buttonClasses({ variant: "ghost", size: "sm" })}
                          href={`/${locale}/idea-di-budget`}
                        >
                          <Lightbulb size={17} aria-hidden />
                          {t("ideaBudget")}
                        </Link>
                      </span>
                      <button
                        className={buttonClasses({ variant: "outline", size: "icon" })}
                        onClick={() => {
                          window.dispatchEvent(new CustomEvent("open-quick-settings"));
                        }}
                        aria-label={t("openSettings")}
                        aria-haspopup="dialog"
                        aria-controls="quick-settings-dialog"
                        title={t("settings")}
                      >
                        <Settings size={19} aria-hidden />
                      </button>
                      <span className="hidden xl:contents">
                        <a
                          className={buttonClasses({ variant: "primary", size: "sm" })}
                          href="https://wa.me/393001234567?text=Ciao!%20Vorrei%20informazioni%20su%20ILMIOBUDGET"
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <MessageCircle size={17} aria-hidden />
                          WhatsApp
                        </a>
                      </span>
                    </>
                  )}
                </div>
              </div>
              <NavTabs />
            </div>
          </div>
        </header>
      ) : (
        <div aria-hidden className="h-0" />
      )}

      {!isOnboarding && <EventNavigation />}
      <QuickSettings showTrigger={!showHeader} />
      <main className="min-h-screen bg-bg text-fg">
        <Background />
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
          <Breadcrumbs />
          {children}
        </div>
      </main>

      <Footer />
    </ToastProvider>
  );
}
