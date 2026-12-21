import type { Catalog, IsoDate } from "../config/content.types.ts";
import { OTHER_OCCASION } from "../state/bag-store.ts";
import { copy, fill } from "./copy.ts";
import { addDays, addMonths, formatLong, isIsoDate } from "./dates.ts";

// The booking form's rules (design 6.4). Pure. Allowlists only: a value either passes as typed,
// with only its leading and trailing whitespace ignored, or gets a clear message. Nothing inside a
// value is ever removed or rewritten. validateBooking() is the only way to make a BookingRequest,
// and buildBookingMessage() accepts nothing else, so no message can be built from unchecked input.

// The joiners U+200C and U+200D sit outside the character classes, as alternatives: inside a class
// between two other characters they read as a joined sequence (no-misleading-character-class). The
// sets of accepted strings are the ones design 6.4 gives.
/** Starts with a letter; letters in any script, combining marks, ZWJ/ZWNJ, spaces and . ' ’ - */
export const NAME_RE = /^\p{L}(?:[\p{L}\p{M} .'’-]|\u200C|\u200D)*$/u;
export const AREA_RE = /^[\p{L}\p{N}](?:[\p{L}\p{M}\p{N} ,.'’()&/#-]|\u200C|\u200D)*$/u;
/** Letters, marks, digits, punctuation, symbols (emoji and their modifiers), spaces and line breaks. No tabs, controls, bidi or private-use characters. */
export const NOTE_RE = /^[\p{L}\p{M}\p{N}\p{P}\p{S}\p{Zs}\n\u200C\u200D]*$/u;

export const NAME_MAX = 60;
export const AREA_MIN = 2;
export const AREA_MAX = 60;
export const NOTE_MAX = 300;
/** Bookings run up to 12 months ahead; collect and return sit within 7 days of the function. */
export const BOOK_AHEAD_MONTHS = 12;
export const WINDOW_DAYS = 7;

export type Handover = "delivery" | "pickup";

/** Every field that can fail, in the order the form shows them (the error summary and first-error focus use it). */
export const BOOKING_FIELDS = ["items", "occasion", "functionDate", "collectDate", "returnDate", "handover", "area", "name", "note"] as const;
export type BookingField = (typeof BOOKING_FIELDS)[number];

export interface BookingInput {
  items: readonly string[];
  occasion: string | null;
  functionDate: IsoDate | null;
  collectDate: IsoDate | null;
  returnDate: IsoDate | null;
  handover: Handover | null;
  area: string;
  name: string;
  note: string;
}

export interface BookingContext {
  today: IsoDate;
  /** Known occasion slugs. */
  occasions: readonly string[];
  delivery: boolean;
  pickup: boolean;
  /** True for a piece that can be booked right now. */
  isAvailable(code: string): boolean;
}

/** A checked request. The brand means only validateBooking() can make one (design 6.4, 11.2). */
export type BookingRequest = Readonly<{
  items: readonly string[];
  occasion: string;
  functionDate: IsoDate;
  collectDate: IsoDate;
  returnDate: IsoDate;
  handover: Handover;
  /** Trimmed; null for pickup. */
  area: string | null;
  /** Trimmed. */
  name: string;
  /** Trimmed, inner line breaks kept; null when empty. */
  note: string | null;
}> & { readonly __valid: true };

export type BookingErrors = Partial<Record<BookingField, string>>;
export type BookingResult = { ok: true; request: BookingRequest } | { ok: false; errors: BookingErrors };

/** Code points, so a letter outside the BMP counts once. */
const length = (value: string): number => [...value].length;

/** The handover options service enables, in the form's order. */
export function handoverOptions(service: { delivery: boolean; pickup: boolean }): Handover[] {
  const options: Handover[] = [];
  if (service.delivery) options.push("delivery");
  if (service.pickup) options.push("pickup");
  return options;
}

/** The context for the demo catalogue's site and today's date. */
export function bookingContext(catalog: Pick<Catalog, "pieces" | "occasions" | "site">, today: IsoDate): BookingContext {
  const available = new Map(catalog.pieces.map((p) => [p.code, p.available]));
  return {
    today,
    occasions: catalog.occasions.map((o) => o.slug),
    delivery: catalog.site.service.delivery,
    pickup: catalog.site.service.pickup,
    isAvailable: (code) => available.get(code) === true,
  };
}

/** The last date the function date may take: today plus 12 months. */
export function latestFunctionDate(today: IsoDate): IsoDate {
  return addMonths(today, BOOK_AHEAD_MONTHS);
}

export function validateBooking(input: BookingInput, ctx: BookingContext): BookingResult {
  const e = copy.bag.errors;
  const errors: BookingErrors = {};

  if (input.items.length === 0) errors.items = e.itemsEmpty;
  else if (input.items.some((code) => !ctx.isAvailable(code))) errors.items = e.itemsBookedOut;

  const occasion = input.occasion;
  if (occasion === null || (occasion !== OTHER_OCCASION && !ctx.occasions.includes(occasion))) errors.occasion = e.occasion;

  const max = latestFunctionDate(ctx.today);
  const fn = input.functionDate;
  const fnReal = isIsoDate(fn);
  if (!fnReal) errors.functionDate = e.functionDate;
  else if (fn < ctx.today) errors.functionDate = e.functionPast;
  else if (fn > max) errors.functionDate = fill(e.functionAhead, { max: formatLong(max) });

  const collect = input.collectDate;
  if (!isIsoDate(collect)) errors.collectDate = e.collect;
  else if (collect < ctx.today) errors.collectDate = e.collectPast;
  else if (fnReal && collect > fn) errors.collectDate = e.collectAfter;
  else if (fnReal && collect < addDays(fn, -WINDOW_DAYS)) errors.collectDate = e.collectEarly;

  const ret = input.returnDate;
  if (!isIsoDate(ret)) errors.returnDate = e.return;
  else if (fnReal && ret < fn) errors.returnDate = e.returnBefore;
  else if (fnReal && ret > addDays(fn, WINDOW_DAYS)) errors.returnDate = e.returnLate;

  const handover = input.handover;
  if (handover === null || !handoverOptions(ctx).includes(handover)) errors.handover = e.handover;

  const area = input.area.trim();
  if (handover === "delivery") {
    if (length(area) < AREA_MIN) errors.area = e.area;
    else if (length(area) > AREA_MAX) errors.area = e.areaLong;
    else if (!AREA_RE.test(area)) errors.area = e.areaChars;
  }

  const name = input.name.trim();
  if (length(name) === 0) errors.name = e.name;
  else if (length(name) > NAME_MAX) errors.name = e.nameLong;
  else if (!NAME_RE.test(name)) errors.name = e.nameChars;

  const note = input.note.trim();
  if (length(note) > NOTE_MAX) errors.note = fill(e.noteLong, { n: length(note) });
  else if (!NOTE_RE.test(note)) errors.note = e.noteChars;

  if (Object.keys(errors).length > 0 || occasion === null || !isIsoDate(fn) || !isIsoDate(collect) || !isIsoDate(ret) || handover === null) {
    return { ok: false, errors };
  }
  const fields: Omit<BookingRequest, "__valid"> = {
    items: [...input.items],
    occasion,
    functionDate: fn,
    collectDate: collect,
    returnDate: ret,
    handover,
    area: handover === "delivery" ? area : null,
    name,
    note: note === "" ? null : note,
  };
  // The one place the brand is given.
  return { ok: true, request: fields as BookingRequest };
}
