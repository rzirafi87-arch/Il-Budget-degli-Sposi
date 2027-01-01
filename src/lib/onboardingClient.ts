import { getBrowserClient } from "@/lib/supabaseBrowser";
import { parseAccountRole, type AccountRole } from "@/lib/accountRole";

export type EventSummary = {
  id: string;
  language?: string | null;
  country?: string | null;
  event_type?: string | null;
};

export type OnboardingStatus =
  | { kind: "anonymous" }
  | { kind: "needs-onboarding"; accessToken: string; nextStep: OnboardingStep; accountRole?: AccountRole | null }
  | { kind: "needs-event-selection"; accessToken: string; events: EventSummary[] }
  | { kind: "complete"; accessToken: string; event: EventSummary };

export type OnboardingStep = "language" | "country" | "event-type";

export class OnboardingError extends Error {
  constructor(public readonly code: "SESSION_CHECK_FAILED" | "PROJECT_CHECK_FAILED") {
    super(code);
    this.name = "OnboardingError";
  }
}

export async function getOnboardingStatus(): Promise<OnboardingStatus> {
  const supabase = getBrowserClient();
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    throw new OnboardingError("SESSION_CHECK_FAILED");
  }

  const accessToken = data.session?.access_token;
  if (!accessToken) return { kind: "anonymous" };

  const response = await fetch("/api/event/resolve", {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new OnboardingError("PROJECT_CHECK_FAILED");
  }

  const payload = (await response.json()) as {
    event?: EventSummary | null;
    events?: EventSummary[];
    status?: string;
    onboarding?: { complete: boolean; nextStep: OnboardingStep | null };
  };
  if (payload.status === "SELECTION_REQUIRED") {
    return { kind: "needs-event-selection", accessToken, events: payload.events || [] };
  }
  // Role chosen at sign-up: lets a supplier or planner without an event skip the host setup.
  const accountRole = parseAccountRole(data.session?.user?.user_metadata?.account_role);
  if (!payload.event) return { kind: "needs-onboarding", accessToken, nextStep: "language", ...(accountRole ? { accountRole } : {}) };
  if (payload.onboarding && !payload.onboarding.complete) {
    return { kind: "needs-onboarding", accessToken, nextStep: payload.onboarding.nextStep || "language" };
  }

  return { kind: "complete", accessToken, event: payload.event };
}
