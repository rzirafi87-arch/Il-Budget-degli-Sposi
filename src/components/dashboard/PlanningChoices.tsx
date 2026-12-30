"use client";

import { AppButtonLink } from "@/components/ui/AppButton";
import { AppCard } from "@/components/ui/AppCard";
import { Church, Landmark, Store, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";

export type PlanningLocationRole = "reception" | "ceremony" | "accommodation" | "party" | "other";
export type PlanningDecision = "undecided" | "selected";
export type PlanningCeremonyType = "civil" | "religious" | "other" | "undecided";

export type PlanningSelections = {
  church: { churches: { name: string } | null } | null;
  locations: Array<{ location_role: string; locations: { name: string } | null }>;
  suppliers: Array<{ id: string; suppliers: { name: string } | null }>;
  decision: { church: PlanningDecision; locationsByRole: Record<PlanningLocationRole, PlanningDecision>; suppliers: PlanningDecision };
  ceremonyType: PlanningCeremonyType;
};

export const EMPTY_PLANNING_SELECTIONS: PlanningSelections = {
  church: null,
  locations: [],
  suppliers: [],
  decision: {
    church: "undecided",
    locationsByRole: { reception: "undecided", ceremony: "undecided", accommodation: "undecided", party: "undecided", other: "undecided" },
    suppliers: "undecided",
  },
  ceremonyType: "undecided",
};

const LOCATION_ROLES: PlanningLocationRole[] = ["reception", "ceremony", "accommodation", "party", "other"];
// Events that usually include a rite in a place of worship.
const EVENTS_WITH_CEREMONY_PLACE = new Set(["wedding", "baptism", "communion", "confirmation", "bar-mitzvah"]);

export type PlanningChoiceCard = {
  key: string;
  kind: "church" | "location" | "suppliers";
  role?: PlanningLocationRole;
  selected: boolean;
  /** Set when the chosen rite makes this step unnecessary. */
  optionalReason?: "civilOptional" | "religiousOptional";
};

/**
 * Decides which choice cards an event shows and in which order. Cards made
 * optional by the chosen rite (e.g. the civil ceremony after a church wedding)
 * move to the end instead of asking to be chosen.
 */
export function buildPlanningChoiceCards(eventType: string, selections: PlanningSelections): PlanningChoiceCard[] {
  const isWedding = eventType === "wedding";
  const churchSelected = selections.decision.church === "selected";
  const roleSelected = (role: PlanningLocationRole) => selections.decision.locationsByRole[role] === "selected";
  const religiousChosen = churchSelected || selections.ceremonyType === "religious";
  const civilChosen = roleSelected("ceremony") || selections.ceremonyType === "civil";

  const cards: PlanningChoiceCard[] = [];
  if (EVENTS_WITH_CEREMONY_PLACE.has(eventType) || churchSelected) {
    cards.push({
      key: "church",
      kind: "church",
      selected: churchSelected,
      optionalReason: isWedding && !churchSelected && civilChosen && !religiousChosen ? "religiousOptional" : undefined,
    });
  }
  for (const role of LOCATION_ROLES) {
    if (!isWedding && role !== "reception" && !roleSelected(role)) continue;
    cards.push({
      key: `location-${role}`,
      kind: "location",
      role,
      selected: roleSelected(role),
      optionalReason: isWedding && role === "ceremony" && !roleSelected(role) && religiousChosen ? "civilOptional" : undefined,
    });
  }
  cards.push({ key: "suppliers", kind: "suppliers", selected: selections.decision.suppliers === "selected" });

  return [...cards.filter((card) => !card.optionalReason), ...cards.filter((card) => card.optionalReason)];
}

export default function PlanningChoices({ eventType, locale, selections }: { eventType: string; locale: string; selections: PlanningSelections }) {
  const t = useTranslations("branch49Planning");
  const cards = buildPlanningChoiceCards(eventType, selections);

  return (
    <section className="mb-8" aria-label={t("dashboard.label")}>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => {
          let Icon: LucideIcon = Landmark;
          let eyebrow: string;
          let title: string;
          let href: string;
          let chooseLabel: string;
          if (card.kind === "church") {
            Icon = Church;
            eyebrow = t("dashboard.church");
            title = selections.church?.churches?.name || t("status.undecided");
            href = `/${locale}/chiese`;
            chooseLabel = t("dashboard.openChurches");
          } else if (card.kind === "location" && card.role) {
            const selected = selections.locations.find((item) => item.location_role === card.role);
            eyebrow = t(`location.roles.${card.role}`);
            title = selected?.locations?.name || t("status.undecided");
            href = `/${locale}/location?role=${card.role}`;
            chooseLabel = t("dashboard.openLocations");
          } else {
            Icon = Store;
            eyebrow = t("dashboard.suppliers");
            title = selections.suppliers.length > 0 ? t("supplier.selectedCount", { count: selections.suppliers.length }) : t("status.undecided");
            href = `/${locale}/fornitori`;
            chooseLabel = t("dashboard.openSuppliers");
          }
          const optional = Boolean(card.optionalReason);
          const status = card.optionalReason ? t(`dashboard.${card.optionalReason}`) : t(`status.${card.selected ? "selected" : "undecided"}`);
          const buttonLabel = card.selected ? t("dashboard.edit") : optional ? t("dashboard.addIfNeeded") : chooseLabel;
          return (
            <AppCard key={card.key} padding="md" className={optional ? "opacity-80" : undefined} data-testid={`planning-choice-${card.key}`}>
              <div className="flex items-start gap-3">
                <span className="app-page-header__icon"><Icon size={21} aria-hidden /></span>
                <div className="min-w-0 flex-1">
                  <p className="app-eyebrow">{eyebrow}</p>
                  <h2 className="break-words text-lg">{optional ? t("dashboard.optional") : title}</h2>
                  <p className="mt-1 text-sm text-muted-fg">{status}</p>
                  <AppButtonLink href={href} variant={optional ? "outline" : "secondary"} className="mt-3">{buttonLabel}</AppButtonLink>
                </div>
              </div>
            </AppCard>
          );
        })}
      </div>
    </section>
  );
}
