"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { locales } from "@/i18n/config";
import { isRecordIdSegment, useBreadcrumbTitles } from "@/lib/breadcrumbTitle";
import { festaLabel, isFestaSection } from "@/features/events/celebrations/festaMenu";

type BreadcrumbItem = {
  label: string;
  href?: string;
};

export default function Breadcrumbs() {
  const pathname = usePathname();
  const locale = useLocale();
  const t = useTranslations("milestone9.breadcrumbs");
  const pageTitle = useBreadcrumbTitles(pathname);

  const routeSegments: Record<string, string> = {
    "": t("home"), dashboard: t("dashboard"), timeline: t("timeline"), budget: t("budget"), invitati: t("guests"),
    "formazione-tavoli": t("tables"), spese: t("expenses"), entrate: t("income"), fornitori: t("vendors"), ricevimento: t("reception"),
    location: t("receptionVenue"), cerimonia: t("ceremony"), chiesa: t("ceremonyVenue"), chiese: t("ceremonyVenue"),
    preferiti: t("favorites"), documenti: t("documents"), "lista-nozze": t("giftList"), "lista-regali": t("giftListOther"), "wedding-planner": t("weddingPlanner"),
    "musica-cerimonia": t("ceremonyMusic"), "musica-ricevimento": t("receptionMusic"), "cose-matrimonio": t("weddingIdeas"),
    "save-the-date": t("saveTheDate"),
    auth: t("signIn"), contatti: t("contacts"),
  };

  // Costruisci i breadcrumbs dal path
  const pathSegments = pathname
    .split("/")
    .filter(Boolean)
    .filter((segment, index) => !(index === 0 && locales.includes(segment as (typeof locales)[number])));

  if (pathSegments.length === 0) {
    return null; // Non mostrare breadcrumbs sulla homepage
  }
  // Pages opened from a shared link (event page, photos, sign-up, entrance): the token is a key, never a label.
  if (pathSegments.some((segment) => /^[A-Za-z0-9_-]{40,64}$/.test(segment))) return null;

  const breadcrumbs: BreadcrumbItem[] = [{ label: t("home"), href: `/${locale}` }];

  let currentPath = "";
  // Festa pages: Home › the menu item (there is no page at /festa itself).
  if (pathSegments[0] === "festa" && isFestaSection(pathSegments[1])) {
    breadcrumbs.push({ label: festaLabel(locale, pathSegments[1]) });
  } else pathSegments.forEach((segment, index) => {
    currentPath += `/${segment}`;
    const isLast = index === pathSegments.length - 1;

    breadcrumbs.push({
      label: routeSegments[segment]
        || (isRecordIdSegment(segment) ? (isLast && pageTitle) || t("detail") : segment.charAt(0).toUpperCase() + segment.slice(1)),
      href: isLast ? undefined : `/${locale}${currentPath}`,
    });
  });

  return (
    <nav className="flex items-center gap-2 text-sm mb-4 overflow-x-auto pb-2" aria-label={t("ariaLabel")}>
      {breadcrumbs.map((crumb, index) => (
        <span key={index} className="flex items-center gap-2 whitespace-nowrap">
          {crumb.href ? (
            <Link href={crumb.href} className="text-gray-600 hover:text-[#A6B5A0] transition-colors font-medium">
              {crumb.label}
            </Link>
          ) : (
            <span className="text-gray-900 font-bold">{crumb.label}</span>
          )}

          {index < breadcrumbs.length - 1 && <span className="text-gray-400" aria-hidden>›</span>}
        </span>
      ))}
    </nav>
  );
}
