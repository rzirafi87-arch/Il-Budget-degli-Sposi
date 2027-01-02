import fs from "node:fs";
import path from "node:path";
import { DEFAULT_IMAGES, PAGE_IMAGES, getPageImageAlts, getPageImages } from "../pageImages";

describe("page carousel assets", () => {
  it("references only versioned local assets that exist with the exact filename case", () => {
    const assets = [...DEFAULT_IMAGES, ...Object.values(PAGE_IMAGES).flat()];
    for (const asset of assets) {
      expect(asset.startsWith("/carousels/")).toBe(true);
      expect(fs.existsSync(path.join(process.cwd(), "public", asset))).toBe(true);
    }
  });

  it("uses the three local Invitati slides for every country", () => {
    expect(getPageImages("invitati", "it")).toEqual([
      "/carousels/invitati/01.svg",
      "/carousels/invitati/02.svg",
      "/carousels/invitati/03.svg",
    ]);
    expect(getPageImages("invitati", "mx")).toHaveLength(3);
  });

  it("shows the event's photos instead of the drawings when the event has them", () => {
    const images = getPageImages("location", "it", "graduation");
    expect(images).toHaveLength(3);
    expect(images[0]).toBe("/images/events/graduation/graduation-3-wide.webp");
    for (const image of images) expect(fs.existsSync(path.join(process.cwd(), "public", image))).toBe(true);
    expect(getPageImages("chiese", "it", "wedding")[0]).toBe("/images/events/wedding/wedding-1-wide.webp");
    expect(getPageImageAlts("location", "mx", "graduation")?.[0]).toBe("Amigos conversan junto al bufé en un local.");
  });

  it("keeps the drawings without an event or for an event without photos", () => {
    expect(getPageImages("invitati", "it", null)).toEqual(PAGE_IMAGES.invitati);
    expect(getPageImages("invitati", "it", "unknown-event")).toEqual(PAGE_IMAGES.invitati);
    expect(getPageImageAlts("invitati", "it", "unknown-event")).toBeUndefined();
  });
});
