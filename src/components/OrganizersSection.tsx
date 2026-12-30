"use client";

import { getBrowserClient } from "@/lib/supabaseBrowser";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";

type Member = { id: string; role: string; email?: string | null };
type Invitation = { id: string; role?: string; invited_email_normalized: string; status: string; delivery_status: string };

const MAX_ORGANIZERS = 10;

/** Other people who organise the same event with their own account (besides the partner). */
export default function OrganizersSection() {
  const locale = useLocale(), t = useTranslations("runtimeUi.organizers"), recoveryT = useTranslations("branch54");
  const [members, setMembers] = useState<Member[]>([]), [invites, setInvites] = useState<Invitation[]>([]), [role, setRole] = useState("");
  const [email, setEmail] = useState(""), [busy, setBusy] = useState(false), [message, setMessage] = useState<string | null>(null), [error, setError] = useState<string | null>(null);
  const alert = useRef<HTMLParagraphElement>(null);

  async function request(path: string, init?: RequestInit) {
    const { data } = await getBrowserClient().auth.getSession();
    if (!data.session) throw new Error("NOT_AUTHENTICATED");
    const r = await fetch(path, { ...init, headers: { Authorization: `Bearer ${data.session.access_token}`, ...(init?.body ? { "Content-Type": "application/json" } : {}), ...init?.headers } });
    const json = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(json.error || "REQUEST_FAILED");
    return json;
  }
  const load = useCallback(async () => {
    setError(null);
    try {
      const m = await request("/api/my/event-members");
      setRole(m.accessRole);
      setMembers((m.members as Member[]).filter((x) => x.role === "organizer"));
      if (m.accessRole === "owner") {
        const i = await request("/api/my/event-invitations");
        setInvites((i.invitations as Invitation[]).filter((x) => x.role === "organizer" && x.status === "pending"));
      }
    } catch { setError("REQUEST_FAILED"); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { if (error) alert.current?.focus(); }, [error]);

  async function act(fn: () => Promise<unknown>, success: string) {
    setBusy(true); setError(null); setMessage(null);
    try { await fn(); setMessage(t(success)); await load(); return true; }
    catch (e) {
      const code = e instanceof Error ? e.message : "";
      if (["ORGANIZER_LIMIT_REACHED", "INVITATION_ALREADY_PENDING", "ALREADY_MEMBER", "CANNOT_INVITE_SELF", "EMAIL_INVALID", "INVITATION_RATE_LIMITED"].includes(code)) setMessage(t(`errors.${code}`));
      else setError("REQUEST_FAILED");
      return false;
    } finally { setBusy(false); }
  }

  if (role !== "owner" && role !== "organizer") return null;
  const used = members.length + invites.length;
  return (
    <section className="mt-8 space-y-4 border-t pt-6" aria-labelledby="organizers-title">
      <h2 id="organizers-title" className="text-xl font-semibold">{t("title")}</h2>
      {role === "organizer" ? (
        <>
          <p>{t("activeAsOrganizer")}</p>
          <button className="app-button app-button--ghost app-button--md text-red-700" disabled={busy} onClick={() => { if (confirm(t("confirmLeave"))) void act(() => request("/api/my/event-members/leave", { method: "POST" }), "left").then((ok) => { if (ok) window.location.replace(`/${locale}/select-event`); }); }}>{t("leave")}</button>
        </>
      ) : (
        <>
          <p className="text-sm text-muted-fg">{t("description")}</p>
          {members.length === 0 && invites.length === 0 && <p>{t("none")}</p>}
          {(members.length > 0 || invites.length > 0) && (
            <ul className="space-y-2">
              {members.map((m) => (
                <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2">
                  <span><span className="break-all">{m.email || t("unknownEmail")}</span> <span className="text-sm text-muted-fg">· {t("active")}</span></span>
                  <button className="app-button app-button--ghost app-button--sm text-red-700" disabled={busy} onClick={() => { if (confirm(t("confirmRemove"))) void act(() => request(`/api/my/event-members/${m.id}`, { method: "DELETE" }), "removed"); }}>{t("remove")}</button>
                </li>
              ))}
              {invites.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2">
                  <span><span className="break-all">{i.invited_email_normalized}</span> <span className="text-sm text-muted-fg">· {t(i.delivery_status === "failed" ? "deliveryFailed" : "pending")}</span></span>
                  <span className="flex flex-wrap gap-2">
                    <button className="app-button app-button--ghost app-button--sm" disabled={busy} onClick={() => void act(() => request("/api/my/event-invitations", { method: "PATCH", body: JSON.stringify({ invitationId: i.id }) }), "resent")}>{t("resend")}</button>
                    <button className="app-button app-button--ghost app-button--sm" disabled={busy} onClick={() => { if (confirm(t("confirmCancel"))) void act(() => request(`/api/my/event-invitations/${i.id}`, { method: "DELETE" }), "cancelled"); }}>{t("cancel")}</button>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="text-sm text-muted-fg">{t("count", { used, max: MAX_ORGANIZERS })}</p>
          {used < MAX_ORGANIZERS && (
            <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); void act(() => request("/api/my/event-invitations", { method: "POST", body: JSON.stringify({ email, role: "organizer" }) }), "sent").then((ok) => { if (ok) setEmail(""); }); }}>
              <label className="block">{t("email")}<input className="mt-1 block min-h-11 w-full border px-3 py-2" type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
              <button type="submit" className="app-button app-button--primary app-button--md" disabled={busy || !email}>{t("invite")}</button>
            </form>
          )}
        </>
      )}
      {message && <p role="status">{message}</p>}
      {error && <><button className="app-button app-button--ghost app-button--md" disabled={busy} onClick={() => void load()}>{recoveryT("retry")}</button><p ref={alert} tabIndex={-1} role="alert">{recoveryT("loadError")}</p></>}
    </section>
  );
}
