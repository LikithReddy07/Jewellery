import type { IsoDate } from "../config/content.types.ts";

// Calendar dates (design 6.2). Dates are "YYYY-MM-DD" strings, and arithmetic runs on UTC day
// numbers of 86,400,000 ms, so no time zone can shift a date. Pure: the bag store, the booking
// rules, the estimate and the WhatsApp messages all use it.

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86400000;

// Fixed names rather than Intl, so Node and every browser print the same text (design 6.2).
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

const pad = (n: number): string => String(n).padStart(2, "0");

/** True for a "YYYY-MM-DD" string that names a real calendar day (so not 2027-02-30). */
export function isIsoDate(value: unknown): value is IsoDate {
  if (typeof value !== "string" || !ISO_DATE_RE.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

function toDay(date: IsoDate): number {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

function fromDay(ms: number): IsoDate {
  const t = new Date(ms);
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}

/** The local calendar date of a Date, as the visitor's own calendar shows it. */
export function localIsoDate(at: Date): IsoDate {
  return `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;
}

export function addDays(date: IsoDate, n: number): IsoDate {
  return fromDay(toDay(date) + n * DAY_MS);
}

/** Whole days from a to b: 12 Feb → 14 Feb is 2. */
export function daysBetween(a: IsoDate, b: IsoDate): number {
  return Math.round((toDay(b) - toDay(a)) / DAY_MS);
}

/** ISO dates compare as strings. */
export function laterOf(a: IsoDate, b: IsoDate): IsoDate {
  return a >= b ? a : b;
}

/**
 * addMonths("2026-12-21", 12) → "2027-12-21". The day is clamped to the target month's length,
 * so addMonths("2027-01-31", 1) is "2027-02-28".
 */
export function addMonths(date: IsoDate, n: number): IsoDate {
  const [y, m, d] = date.split("-").map(Number);
  const months = y * 12 + (m - 1) + n;
  const year = Math.floor(months / 12);
  const month = months - year * 12; // 0-based
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return `${year}-${pad(month + 1)}-${pad(Math.min(d, last))}`;
}

/** formatLong("2027-02-13") → "Sat 13 Feb 2027". */
export function formatLong(date: IsoDate): string {
  const t = new Date(toDay(date));
  return `${WEEKDAYS[t.getUTCDay()]} ${t.getUTCDate()} ${MONTHS[t.getUTCMonth()]} ${t.getUTCFullYear()}`;
}

/** formatDay("2026-12-20") → "20 Dec 2026", for dates that aren't a booking day (the gold rate's date). */
export function formatDay(date: IsoDate): string {
  const t = new Date(toDay(date));
  return `${t.getUTCDate()} ${MONTHS[t.getUTCMonth()]} ${t.getUTCFullYear()}`;
}

/**
 * formatShort("2027-02-12") → "Fri 12 Feb", for the collect and return dates next to the function
 * date. The year is added when it differs from the function date's: "Thu 31 Dec 2026".
 */
export function formatShort(date: IsoDate, functionDate: IsoDate | null = null): string {
  const t = new Date(toDay(date));
  const short = `${WEEKDAYS[t.getUTCDay()]} ${t.getUTCDate()} ${MONTHS[t.getUTCMonth()]}`;
  return functionDate !== null && functionDate.slice(0, 4) !== date.slice(0, 4) ? `${short} ${t.getUTCFullYear()}` : short;
}

/** The collect and return dates a function date suggests: the day before (never before today) and the day after. */
export function defaultDates(functionDate: IsoDate, today: IsoDate): { collect: IsoDate; ret: IsoDate } {
  return { collect: laterOf(today, addDays(functionDate, -1)), ret: addDays(functionDate, 1) };
}
