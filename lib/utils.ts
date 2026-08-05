import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

// Tapish's schedule is written in Asia/Kolkata wall-clock time. JS Date's
// getHours()/getMinutes() silently convert to whatever timezone the runtime
// happens to be in (a Vercel server is usually UTC) — wrong for a fixed
// personal schedule. These helpers read/compare wall-clock time-of-day
// directly instead, so "Current Mission" is correct no matter where this
// runs.
const IST_TZ = "Asia/Kolkata";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Minutes since midnight, read straight from the ISO string's HH:MM. */
export function wallTimeMinutes(iso: string): number {
  const match = iso.match(/T(\d{2}):(\d{2})/);
  if (!match) return 0;
  return parseInt(match[1], 10) * 60 + parseInt(match[2], 10);
}

/** The current wall-clock minute-of-day in Asia/Kolkata, regardless of server tz. */
export function nowMinutesIST(): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: IST_TZ,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date());
  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return h * 60 + m;
}

/** Today's date (Asia/Kolkata) as YYYY-MM-DD, for filtering by Deadline/Date. */
export function todayIsoIST(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: IST_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function formatTime(iso: string): string {
  if (!iso) return "--:--";
  const mins = wallTimeMinutes(iso);
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${m.toString().padStart(2, "0")} ${period}`;
}

/** Minutes from now until this wall-clock time, wrapping past midnight if needed. */
export function minutesUntil(iso: string): number {
  let target = wallTimeMinutes(iso);
  const now = nowMinutesIST();
  if (target < now) target += 1440;
  return target - now;
}

export function todayName(): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: IST_TZ,
    weekday: "long",
  }).format(new Date());
}

/**
 * IST-correct YYYY-MM-DD for "today + offsetDays". Using
 * new Date().toISOString().slice(0,10) is UTC-based and can land on the
 * wrong calendar day for hours after ~6:30pm IST (already past midnight
 * UTC) — this avoids that by doing the day-of-month math in IST throughout.
 */
export function dateIsoWithOffsetIST(offsetDays: number): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: IST_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const y = Number(parts.find((p) => p.type === "year")?.value);
  const m = Number(parts.find((p) => p.type === "month")?.value);
  const d = Number(parts.find((p) => p.type === "day")?.value);
  // Noon UTC anchor avoids any DST/offset edge cases when adding days.
  const anchor = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  anchor.setUTCDate(anchor.getUTCDate() + offsetDays);
  return anchor.toISOString().slice(0, 10);
}

/** Weekday name ("Monday" etc.) for a given YYYY-MM-DD, timezone-safe. */
export function weekdayNameForDate(dateIso: string): string {
  const anchor = new Date(`${dateIso}T12:00:00Z`); // noon UTC: same calendar day everywhere
  return new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "UTC" }).format(anchor);
}

/**
 * Next.js's basePath does NOT get automatically prepended to manual
 * fetch("/api/...") calls (only built-in navigation like <Link> gets that).
 * Every client-side fetch to our own API routes should go through this
 * helper so it keeps working under an optional basePath.
 */
export function apiPath(path: string): string {
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  return `${base}${path}`;
}
