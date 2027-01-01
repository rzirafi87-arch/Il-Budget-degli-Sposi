import { accountRoleDestination, isAccountRoleLandingPath, parseAccountRole } from "@/lib/accountRole";
import { onboardingDestination } from "@/lib/onboardingRouting";

describe("account role routing", () => {
  it("accepts only the three known roles", () => {
    expect(parseAccountRole("supplier")).toBe("supplier");
    expect(parseAccountRole("admin")).toBeNull();
    expect(parseAccountRole(undefined)).toBeNull();
  });

  it("sends suppliers to their dashboard and planners to the events list", () => {
    expect(accountRoleDestination("it", "supplier", true)).toBe("/it/fornitori-dashboard");
    expect(accountRoleDestination("en", "planner", true)).toBe("/en/anteprima/feste");
    expect(accountRoleDestination("it", "planner", false)).toBe("/it/wizard");
    expect(accountRoleDestination("it", "host", true)).toBeNull();
    expect(isAccountRoleLandingPath("/it/fornitori-dashboard")).toBe(true);
    expect(isAccountRoleLandingPath("https://evil.example/it/wizard")).toBe(false);
  });

  it("skips the host setup for a supplier or planner without an event", () => {
    const base = { kind: "needs-onboarding" as const, accessToken: "t", nextStep: "language" as const };
    expect(onboardingDestination({ ...base, accountRole: "supplier" })).toBe("/fornitori-dashboard");
    expect(onboardingDestination({ ...base, accountRole: "planner" }, { celebrationPreview: true })).toBe("/anteprima/feste");
    expect(onboardingDestination({ ...base, accountRole: "planner" })).toBe("/select-language");
    expect(onboardingDestination({ ...base, accountRole: "host" })).toBe("/select-language");
  });
});
