import type { OnboardingStatus } from "@/lib/onboardingClient";
import { eventDestination, type EventDestinationOptions } from "./eventDestination";

export function onboardingDestination(status: OnboardingStatus, options: EventDestinationOptions = {}): string {
  if (status.kind === "anonymous") return "/auth";
  if (status.kind === "complete") return options.celebrationPreview
    ? eventDestination('', { eventId: status.event.id, eventType: status.event.event_type || '' }, options)
    : "/dashboard";
  if (status.kind === "needs-event-selection") return "/select-event";
  if (status.accountRole === "supplier") return "/fornitori-dashboard";
  if (status.accountRole === "planner" && options.celebrationPreview) return "/anteprima/feste";
  if (status.nextStep === "country") return "/select-country";
  if (status.nextStep === "event-type") return "/select-event-type";
  return "/select-language";
}
