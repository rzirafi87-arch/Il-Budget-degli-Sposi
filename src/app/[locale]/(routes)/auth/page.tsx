"use client";

import { AUTH_RESEND_COOLDOWN_SECONDS, authErrorKey, safeInternalPath } from "@/lib/auth";
import { publicEventTypeCapabilities } from "@/lib/eventTypeCapabilities";
import { usePrivateEventPreview } from "@/components/PrivateEventPreview";
import { plannerCreationRoute } from "@/lib/eventDestination";
import { getBrowserClient } from "@/lib/supabaseBrowser";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { accountRoleCopy, accountRoleDestination, parseAccountRole, type AccountRole } from "@/lib/accountRole";

const supabase = getBrowserClient();
type Mode = "login" | "register" | "forgot" | "waiting";

export default function AuthPage() {
  const locale = useLocale();
  const t = useTranslations("runtimeUi.auth");
  const tGlobal = useTranslations();
  const journeyT = useTranslations("branch54");
  const [mode, setMode] = useState<Mode>("login");
  const [role, setRole] = useState<AccountRole | null>(null);
  const roleT = accountRoleCopy(locale);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [partyName, setPartyName] = useState("");
  const [partyDate, setPartyDate] = useState("");
  const [partnerEmail, setPartnerEmail] = useState("");
  const [weddingDate, setWeddingDate] = useState("");
  const [brideBudget, setBrideBudget] = useState("");
  const [groomBudget, setGroomBudget] = useState("");
  const [eventType, setEventType] = useState("wedding");
  const [signupTarget, setSignupTarget] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const returnPath = typeof window === "undefined" ? `/${locale}/dashboard` : safeInternalPath(new URLSearchParams(window.location.search).get("next"), `/${locale}/dashboard`);

  const published = usePrivateEventPreview();
  // A published planner type has its own creation page: sign up plainly and land there.
  const plannerRoute = (type: string) => published ? plannerCreationRoute(locale, type) : null;
  const baptismIntent = returnPath === `/${locale}/battesimo`;
  const invitationIntent = returnPath.startsWith(`/${locale}/invitation`);
  // First question of a new sign-up: who are you? Baptism and invitation links already know.
  const askRole = mode === "register" && !baptismIntent && !invitationIntent;
  const roleTarget = askRole && role && role !== "host" ? accountRoleDestination(locale, role, published) : null;

  useEffect(() => {
    // "Inizia" links open the sign-up directly (?mode=register), optionally with a role.
    const params = new URLSearchParams(window.location.search);
    if (params.get("mode") === "register") setMode("register");
    setRole(parseAccountRole(params.get("role")));
  }, []);
  useEffect(() => { if (error) errorRef.current?.focus(); }, [error]);
  useEffect(() => { if (!cooldown) return; const timer = window.setInterval(() => setCooldown(v => Math.max(0, v - 1)), 1000); return () => window.clearInterval(timer); }, [cooldown]);
  useEffect(() => { supabase.auth.getSession().then(({ data }) => { if (data.session) window.location.replace(returnPath); }); }, [returnPath]);

  async function request(path: string, body: object) {
    const response = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(json.error || "Request failed");
    return json;
  }

  async function signUp() {
    setError(null); setMessage(null); setLoading(true);
    try {
      const plannerTarget = plannerRoute(eventType);
      setSignupTarget(roleTarget || plannerTarget);
      if (roleTarget && role) {
        // Planners and suppliers create only the account and continue from their own page.
        await request("/api/auth/register", { primaryEmail: email, password, accountRole: role, next: roleTarget });
      } else if (baptismIntent) {
        const { data, error: signupError } = await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: window.location.origin + returnPath } });
        if (signupError) throw signupError;
        if (data?.session) { window.location.assign(returnPath); return; }
      } else if (plannerTarget) {
        // Account only, through the branded confirmation email; the planner creates the event.
        await request("/api/auth/register", { primaryEmail: email, password, eventType, next: plannerTarget });
      } else await request("/api/auth/register", { primaryEmail: email, password, eventType, ...(eventType === "eighteenth" ? {name: partyName, date: partyDate, budget: Number(brideBudget)} : {}), partnerEmail: partnerEmail || undefined, weddingDate: weddingDate || undefined, brideBudget: brideBudget ? Number(brideBudget) : undefined, groomBudget: groomBudget ? Number(groomBudget) : undefined, totalBudget: eventType !== "wedding" && brideBudget ? Number(brideBudget) : undefined, next: returnPath });
      setMode("waiting"); setCooldown(AUTH_RESEND_COOLDOWN_SECONDS);
    } catch (e) { setError(t(`errors.${authErrorKey(e instanceof Error ? e.message : undefined)}`)); }
    finally { setLoading(false); }
  }

  async function signIn() {
    setError(null); setMessage(null); setLoading(true);
    try {
    const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (authError) { setError(t(`errors.${authErrorKey(authError.message)}`)); if (authError.message.toLowerCase().includes("email not confirmed")) setMode("waiting"); }
    else window.location.assign(returnPath);
    } catch { setError(journeyT("loadError")); }
    finally { setLoading(false); }
  }

  async function resend() {
    if (cooldown || loading) return;
    setError(null); setLoading(true);
    try { if (baptismIntent) { const { error: resendError } = await supabase.auth.resend({ type: "signup", email: email.trim(), options: { emailRedirectTo: window.location.origin + returnPath } }); if (resendError) throw resendError; } else await request("/api/auth/resend", signupTarget ? { email, next: signupTarget } : { email }); setMessage(journeyT("emailSent")); setCooldown(AUTH_RESEND_COOLDOWN_SECONDS); }
    catch (e) { setError(t(`errors.${authErrorKey(e instanceof Error ? e.message : undefined)}`)); }
    finally { setLoading(false); }
  }

  async function recover() {
    setError(null); setLoading(true);
    try { await request("/api/auth/recovery", { email }); setMessage(journeyT("emailSent")); }
    catch (e) { setError(t(`errors.${authErrorKey(e instanceof Error ? e.message : undefined)}`)); }
    finally { setLoading(false); }
  }

  if (mode === "waiting") return <main className="mx-auto max-w-lg space-y-5 p-8"><h1 className="text-2xl font-bold">{t("confirmationTitle")}</h1><p>{t("confirmationBody")}</p><p className="text-sm text-muted-fg">{email}</p><button className="app-button app-button--primary app-button--md" onClick={resend} disabled={loading || cooldown > 0}>{t("resend")}{cooldown ? ` (${cooldown}s)` : ""}</button><button className="app-button app-button--ghost app-button--md" type="button" onClick={() => { setMode("login"); setError(null); }}>{t("backToLogin")}</button>{message && <p role="status" className="text-green-700">{message}</p>}{error && <p ref={errorRef} tabIndex={-1} role="alert" className="text-red-700">{error}</p>}</main>;

  return <main className="mx-auto w-full max-w-lg space-y-4 p-4 sm:p-8"><form className="space-y-4" onSubmit={event => { event.preventDefault(); if (loading) return; void (mode === "login" ? signIn() : mode === "register" ? signUp() : recover()); }}><h1 className="text-2xl font-bold">{t("title")}</h1>{baptismIntent && <p>{tGlobal("events.baptism")}</p>}
    {askRole && !role && <fieldset className="space-y-3"><legend className="text-lg font-semibold">{roleT.question}</legend><p className="text-sm text-muted-fg">{roleT.hint}</p>{(["host", "planner", "supplier"] as const).map(item => <button key={item} type="button" className="block w-full rounded-xl border border-border bg-bg p-4 text-left hover:border-primary focus-ring-sage" onClick={() => { setRole(item); setError(null); }}><span className="block font-semibold">{roleT.roles[item].title}</span><span className="mt-1 block text-sm text-muted-fg">{roleT.roles[item].body}</span></button>)}</fieldset>}
    {askRole && role && <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--surface-muted)] px-4 py-3"><span className="font-semibold">{roleT.roles[role].title}</span><button type="button" className="app-button app-button--ghost app-button--md" onClick={() => setRole(null)}>{roleT.change}</button></div>}
    {askRole && role === "planner" && <p className="text-sm text-muted-fg">{roleT.plannerNote}</p>}
    {askRole && role === "supplier" && <p className="text-sm text-muted-fg">{roleT.supplierNote}</p>}
    {mode === "register" && !baptismIntent && (!askRole || role === "host") && <><label className="block">{t("eventType")}<select className="mt-1 block min-h-11 w-full border bg-bg px-3 py-2 text-fg" value={eventType} onChange={e => setEventType(e.target.value)}>{publicEventTypeCapabilities().map(event => <option key={event.slug} value={event.slug} disabled={event.availabilityStatus !== "READY" && !plannerRoute(event.slug)}>{tGlobal(`events.${event.slug}`)}{event.availabilityStatus !== "READY" && !plannerRoute(event.slug) ? ` — ${tGlobal("comingSoon")}` : ""}</option>)}</select></label>{eventType === "eighteenth" && <>
      <label className="block">{tGlobal("party18.name")}<input className="block w-full border p-2" required maxLength={120} value={partyName} onChange={e => setPartyName(e.target.value)} /></label>
      <label className="block">{tGlobal("party18.date")}<input className="block w-full border p-2" required type="date" value={partyDate} onChange={e => setPartyDate(e.target.value)} /></label>
    </>}{eventType === "wedding" && <><label className="block">{t("partnerEmail")}<input className="mt-1 block min-h-11 w-full border px-3 py-2" type="email" autoComplete="email" value={partnerEmail} onChange={e => setPartnerEmail(e.target.value)} /></label><label className="block">{t("weddingDate")}<input className="mt-1 block min-h-11 w-full border px-3 py-2" type="date" value={weddingDate} onChange={e => setWeddingDate(e.target.value)} /></label></>}<div className="grid gap-3 sm:grid-cols-2"><label className="block">{eventType === "wedding" ? t("brideBudget") : t("totalBudget")}<input className="mt-1 block min-h-11 w-full border px-3 py-2" type="number" step="0.01" min="0" inputMode="decimal" required={eventType === "eighteenth"} value={brideBudget} onChange={e => setBrideBudget(e.target.value)} /></label>{eventType === "wedding" && <label className="block">{t("groomBudget")}<input className="mt-1 block min-h-11 w-full border px-3 py-2" type="number" step="0.01" min="0" inputMode="decimal" value={groomBudget} onChange={e => setGroomBudget(e.target.value)} /></label>}</div></>}
    {!(askRole && !role) && <><label className="block">{journeyT("email")}<input className="mt-1 block min-h-11 w-full border px-3 py-2" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required aria-describedby={error ? "auth-error" : undefined} /></label>
    {mode !== "forgot" && <div><PasswordInput minLength={mode === "register" ? 10 : undefined} autoComplete={mode === "register" ? "new-password" : "current-password"} value={password} onChange={e => setPassword(e.target.value)} required aria-describedby={error ? "auth-error" : undefined} />{mode === "register" && <span className="text-xs text-muted-fg">{t("passwordHint")}</span>}</div>}</>}
    <div className="flex flex-wrap gap-2">{!(askRole && !role) && <button className="app-button app-button--primary app-button--md" type="submit" disabled={loading || !email || (mode !== "forgot" && !password)}>{loading ? t("working") : mode === "login" ? t("signIn") : mode === "register" ? t("register") : t("sendInstructions")}</button>}{mode === "login" && <><button className="app-button app-button--ghost app-button--md" type="button" onClick={() => setMode("register")}>{t("register")}</button><button className="app-button app-button--ghost app-button--md" type="button" onClick={() => setMode("forgot")}>{t("forgotPassword")}</button></>}{mode !== "login" && <button className="app-button app-button--ghost app-button--md" type="button" onClick={() => setMode("login")}>{t("backToLogin")}</button>}</div>
    {message && <p role="status" className="text-green-700">{message}</p>}{error && <p id="auth-error" ref={errorRef} tabIndex={-1} role="alert" className="text-red-700">{error}</p>}
  </form></main>;
}
