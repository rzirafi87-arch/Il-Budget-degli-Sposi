import { randomBytes } from "node:crypto";
import { eventRsvpEnabled } from "@/lib/eventRsvp";

/**
 * Messages to all guests and the date poll, both shown on the guest page of the event.
 * On a Preview deployment they follow the celebrations preview; on Production they stay off until
 * EVENT_GUEST_UPDATES_PUBLIC=1 is set deliberately (and need the guest page itself to be on).
 */
export function guestUpdatesEnabled() {
  if (!eventRsvpEnabled()) return false;
  if (process.env.EVENT_GUEST_UPDATES_PUBLIC === "1") return true;
  return process.env.CELEBRATION_PREVIEW === "1" && process.env.VERCEL_ENV !== "production";
}

export const MAX_ANNOUNCEMENTS = 50;
export const MAX_ANNOUNCEMENT_LENGTH = 1000;
export const MAX_POLL_OPTIONS = 8;
export type PollAnswer = "yes" | "maybe" | "no";
export type PollOption = { id: string; date: string; time: string };
export type PollTally = Record<string, { yes: number; maybe: number; no: number }>;

const OPTION_ID = /^[a-z0-9]{8,16}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

export const newOptionId = () => randomBytes(6).toString("hex");
export const isOptionId = (value: unknown): value is string => typeof value === "string" && OPTION_ID.test(value);

function realDate(value: string) {
  if (!DATE.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/** Message text from the organiser: trimmed, control characters other than new lines removed. */
export function cleanAnnouncement(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, "").replace(/\n{3,}/g, "\n\n").trim();
  return text && text.length <= MAX_ANNOUNCEMENT_LENGTH ? text : null;
}

/**
 * Dates proposed by the organiser: 2 to 8 real, distinct date/time pairs. Existing ids are kept so
 * votes stay attached; new options get a fresh id. Sorted by date and time.
 */
export function parsePollOptions(value: unknown): PollOption[] | null {
  if (!Array.isArray(value) || value.length < 2 || value.length > MAX_POLL_OPTIONS) return null;
  const options: PollOption[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return null;
    const { id, date, time } = item as Record<string, unknown>;
    if (id !== undefined && id !== null && !isOptionId(id)) return null;
    if (typeof date !== "string" || !realDate(date)) return null;
    if (time !== undefined && time !== "" && (typeof time !== "string" || !TIME.test(time))) return null;
    const slot = `${date} ${time || ""}`;
    if (seen.has(slot)) return null;
    seen.add(slot);
    options.push({ id: (id as string | undefined) || newOptionId(), date, time: (time as string | undefined) || "" });
  }
  if (new Set(options.map((o) => o.id)).size !== options.length) return null;
  return options.sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
}

/** A guest's answers: at least one, only for existing options, each yes / maybe / no. */
export function parsePollAnswers(value: unknown, options: PollOption[]): Record<string, PollAnswer> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const ids = new Set(options.map((o) => o.id));
  const entries = Object.entries(value as Record<string, unknown>);
  if (!entries.length || entries.length > MAX_POLL_OPTIONS) return null;
  const answers: Record<string, PollAnswer> = {};
  for (const [key, answer] of entries) {
    if (!ids.has(key) || (answer !== "yes" && answer !== "maybe" && answer !== "no")) return null;
    answers[key] = answer;
  }
  return answers;
}

/** Counts per option; answers to options removed later are ignored. */
export function tallyVotes(options: PollOption[], votes: { answers: unknown }[]): PollTally {
  const tally: PollTally = Object.fromEntries(options.map((o) => [o.id, { yes: 0, maybe: 0, no: 0 }]));
  for (const vote of votes) {
    if (!vote.answers || typeof vote.answers !== "object") continue;
    for (const [key, answer] of Object.entries(vote.answers as Record<string, unknown>)) {
      if (tally[key] && (answer === "yes" || answer === "maybe" || answer === "no")) tally[key][answer] += 1;
    }
  }
  return tally;
}

/** The option most people can make: most yes, then most maybe, then the earliest. */
export function bestOption(options: PollOption[], tally: PollTally): string | null {
  let best: PollOption | null = null;
  for (const option of options) {
    const t = tally[option.id];
    if (!t || t.yes + t.maybe === 0) continue;
    const b = best ? tally[best.id] : null;
    if (!b || t.yes > b.yes || (t.yes === b.yes && t.maybe > b.maybe)) best = option;
  }
  return best?.id || null;
}
