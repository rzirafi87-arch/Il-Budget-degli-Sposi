/** @jest-environment node */
import { bestOption, cleanAnnouncement, guestUpdatesEnabled, parsePollAnswers, parsePollOptions, tallyVotes } from "@/lib/eventGuestUpdates";

describe("guest messages and date poll rules", () => {
  const env = process.env;
  afterEach(() => { process.env = env; });

  it("is on in Preview, off in Production unless both switches are on", () => {
    process.env = { ...env, CELEBRATION_PREVIEW: "1", VERCEL_ENV: "preview" };
    expect(guestUpdatesEnabled()).toBe(true);
    process.env = { ...env, CELEBRATION_PREVIEW: "1", VERCEL_ENV: "production" };
    expect(guestUpdatesEnabled()).toBe(false);
    process.env.EVENT_GUEST_UPDATES_PUBLIC = "1";
    expect(guestUpdatesEnabled()).toBe(false); // the guest page itself is still off
    process.env.EVENT_RSVP_PUBLIC = "1";
    expect(guestUpdatesEnabled()).toBe(true);
    delete process.env.EVENT_GUEST_UPDATES_PUBLIC;
    expect(guestUpdatesEnabled()).toBe(false);
  });

  it("cleans messages and refuses empty or long ones", () => {
    expect(cleanAnnouncement("  Ritrovo alle 18\r\n\r\n\r\n\r\nA dopo \u0007 ")).toBe("Ritrovo alle 18\n\nA dopo");
    expect(cleanAnnouncement("   ")).toBeNull();
    expect(cleanAnnouncement("x".repeat(1001))).toBeNull();
    expect(cleanAnnouncement(42)).toBeNull();
  });

  it("accepts 2 to 8 real, distinct dates, keeps ids and sorts them", () => {
    const options = parsePollOptions([{ date: "2027-05-08", time: "" }, { id: "abcdef012345", date: "2027-05-01", time: "18:00" }]);
    expect(options).toEqual([{ id: "abcdef012345", date: "2027-05-01", time: "18:00" }, expect.objectContaining({ date: "2027-05-08", time: "" })]);
    expect(options![1].id).toMatch(/^[a-z0-9]{8,16}$/);
    expect(parsePollOptions([{ date: "2027-05-01" }])).toBeNull();
    expect(parsePollOptions([{ date: "2027-02-30" }, { date: "2027-05-01" }])).toBeNull();
    expect(parsePollOptions([{ date: "2027-05-01", time: "25:00" }, { date: "2027-05-02" }])).toBeNull();
    expect(parsePollOptions([{ date: "2027-05-01" }, { date: "2027-05-01", time: "" }])).toBeNull();
    expect(parsePollOptions([{ id: "BAD!", date: "2027-05-01" }, { date: "2027-05-02" }])).toBeNull();
    expect(parsePollOptions(Array.from({ length: 9 }, (_, i) => ({ date: `2027-05-0${i + 1}` })))).toBeNull();
  });

  it("checks answers, counts votes and finds the best date", () => {
    const options = [{ id: "aaaaaaaa", date: "2027-05-01", time: "" }, { id: "bbbbbbbb", date: "2027-05-08", time: "" }];
    expect(parsePollAnswers({ aaaaaaaa: "yes" }, options)).toEqual({ aaaaaaaa: "yes" });
    expect(parsePollAnswers({}, options)).toBeNull();
    expect(parsePollAnswers({ cccccccc: "yes" }, options)).toBeNull();
    expect(parsePollAnswers({ aaaaaaaa: "forse" }, options)).toBeNull();
    const tally = tallyVotes(options, [
      { answers: { aaaaaaaa: "yes", bbbbbbbb: "maybe" } },
      { answers: { aaaaaaaa: "no", bbbbbbbb: "yes", gone0000: "yes" } },
      { answers: { bbbbbbbb: "yes" } },
    ]);
    expect(tally).toEqual({ aaaaaaaa: { yes: 1, maybe: 0, no: 1 }, bbbbbbbb: { yes: 2, maybe: 1, no: 0 } });
    expect(bestOption(options, tally)).toBe("bbbbbbbb");
    expect(bestOption(options, tallyVotes(options, []))).toBeNull();
  });
});
