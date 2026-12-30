import fs from "node:fs";
import path from "node:path";
import { FINANCIAL_PERMISSIONS } from "@/lib/financialAuthorization";
import { PLANNING_SELECTION_PERMISSIONS } from "@/lib/planningSelectionAuthorization";

const read = (file: string) => fs.readFileSync(path.join(process.cwd(), file), "utf8");

describe("Co-organisers on the same event", () => {
  const migration = read("supabase/migrations/20261230120000_event_co_organizers.sql");
  const rollback = read("scripts/rollback/event-co-organizers-rollback.sql");
  const invitations = read("src/app/api/my/event-invitations/route.ts");

  test("adds the organizer role without touching owner-only rules", () => {
    expect(migration).toContain("check (role in ('owner', 'partner', 'organizer'))");
    expect(migration).toContain("when m.status = 'active' and m.role = 'organizer' then 'organizer'");
    expect(migration).not.toMatch(/create or replace function public\.is_event_owner/);
    expect(migration).toContain("ORGANIZER_LIMIT_REACHED");
    expect(migration).toContain("PARTNER_ALREADY_ACTIVE");
  });

  test("keeps acceptance server-only", () => {
    expect(migration).toContain("revoke all on function public.accept_event_invitation(text,uuid) from public,anon,authenticated;");
    expect(migration).toContain("grant execute on function public.accept_event_invitation(text,uuid) to service_role;");
  });

  test("has a rollback that restores the partner-only rules", () => {
    expect(rollback).toContain("delete from public.event_members where role = 'organizer'");
    expect(rollback).toContain("check (role in ('owner', 'partner'))");
    expect(rollback).toContain("when m.status = 'active' and m.role = 'partner' then 'partner'");
    expect(rollback).not.toContain("then 'organizer'");
  });

  test("the API keeps one partner and limits organisers", () => {
    expect(invitations).toContain('eq("role", "partner").eq("status", "pending")');
    expect(invitations).toContain("ORGANIZER_LIMIT_REACHED");
    expect(invitations).toContain("organizer-invite:");
  });

  test("organisers edit shared data like the partner", () => {
    expect(FINANCIAL_PERMISSIONS.organizer).toEqual(FINANCIAL_PERMISSIONS.partner);
    expect(PLANNING_SELECTION_PERMISSIONS.organizer).toEqual(PLANNING_SELECTION_PERMISSIONS.partner);
  });

  test.each(["it", "en", "es", "fr", "de"])("has %s texts", (locale) => {
    const json = JSON.parse(read(`src/messages/${locale}.json`));
    expect(json.runtimeUi.organizers.title).toBeTruthy();
    expect(json.runtimeUi.organizers.errors.ORGANIZER_LIMIT_REACHED).toBeTruthy();
    expect(json.runtimeUi.partnerLifecycle.organizerTitle).toBeTruthy();
  });
});
