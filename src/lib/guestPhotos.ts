import { randomBytes } from "node:crypto";

export const PHOTO_BUCKET = "event-photos";
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const SIGNED_URL_SECONDS = 60 * 60;
export type PhotoMime = "image/jpeg" | "image/png" | "image/webp";
export type PhotoVisibility = "private" | "public";

/**
 * Server-side switch. On a Preview deployment the photos follow the celebrations preview;
 * on Production they stay off until GUEST_PHOTOS_PUBLIC=1 is set deliberately.
 */
export function guestPhotosEnabled() {
  if (process.env.GUEST_PHOTOS_PUBLIC === "1") return true;
  return process.env.CELEBRATION_PREVIEW === "1" && process.env.VERCEL_ENV !== "production";
}

export function newPhotoToken() {
  return randomBytes(32).toString("base64url");
}

export function isPhotoToken(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{40,64}$/.test(value);
}

/** Detects the real image type from the first bytes; the browser-declared type is not trusted. */
export function sniffPhoto(bytes: Uint8Array): PhotoMime | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((b, i) => bytes[i] === b)) return "image/png";
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "image/webp";
  return null;
}

export function cleanUploaderName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const clean = value.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 60);
  return clean || null;
}

export const PHOTO_EXTENSION: Record<PhotoMime, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
