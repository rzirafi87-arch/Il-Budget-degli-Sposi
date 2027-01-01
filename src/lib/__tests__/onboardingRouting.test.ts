import type { OnboardingStatus } from "@/lib/onboardingClient";
import { onboardingDestination } from "@/lib/onboardingRouting";

describe("Branch 48 server-derived onboarding routing", () => {
  it.each(['wedding', 'baptism', 'eighteenth', 'birthday', 'fifty', 'bachelor-party', 'bachelorette-party'])('returns a resolved %s user to its planner in the private experience', eventType => {
    const status: OnboardingStatus = { kind: 'complete', accessToken: 'synthetic', event: { id: 'selected', event_type: eventType } };
    const expected = eventType === 'baptism' ? '/battesimo?eventId=selected'
      : ['birthday', 'fifty', 'eighteenth', 'bachelor-party', 'bachelorette-party'].includes(eventType) ? `/anteprima/feste?eventId=selected&type=${eventType}` : '/dashboard';
    expect(onboardingDestination(status, { celebrationPreview: true })).toBe(expected);
    expect(onboardingDestination(status)).toBe('/dashboard');
  });
  it.each<[OnboardingStatus, string]>([
    [{ kind: "anonymous" }, "/auth"],
    [{ kind: "needs-onboarding", accessToken: "token", nextStep: "language" }, "/select-language"],
    [{ kind: "needs-onboarding", accessToken: "token", nextStep: "country" }, "/select-country"],
    [{ kind: "needs-onboarding", accessToken: "token", nextStep: "event-type" }, "/select-event-type"],
    [{ kind: "needs-event-selection", accessToken: "token", events: [] }, "/select-event"],
    [{ kind: "complete", accessToken: "token", event: { id: "event" } }, "/dashboard"],
  ])("maps %o to %s", (status, expected) => {
    expect(onboardingDestination(status)).toBe(expected);
  });
});
