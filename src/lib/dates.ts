import type { IsoDate } from "../config/content.types.ts";

// Calendar dates (design 6.2). Dates are "YYYY-MM-DD" strings, and arithmetic runs on UTC day
// numbers of 86,400,000 ms, so no time zone can shift a date. Pure. This holds what the bag store
// and the piece page's "Ask about this piece" message need; formatShort and addMonths arrive with
// the booking form.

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

/** formatLong("2027-02-13") → "Sat 13 Feb 2027". */
export function formatLong(date: IsoDate): string {
  const t = new Date(toDay(date));
  return `${WEEKDAYS[t.getUTCDay()]} ${t.getUTCDate()} ${MONTHS[t.getUTCMonth()]} ${t.getUTCFullYear()}`;
}

/** The collect and return dates a function date suggests: the day before (never before today) and the day after. */
export function defaultDates(functionDate: IsoDate, today: IsoDate): { collect: IsoDate; ret: IsoDate } {
  return { collect: laterOf(today, addDays(functionDate, -1)), ret: addDays(functionDate, 1) };
}
