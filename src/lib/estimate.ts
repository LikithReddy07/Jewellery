import type { Catalog, IsoDate, Piece } from "../config/content.types.ts";
import { copy, fill, plural } from "./copy.ts";
import { daysBetween, isIsoDate } from "./dates.ts";
import { groupINR } from "./money.ts";

// The bag's estimate (design 6.3): rent for the rental period, extra days, set prices, the
// refundable deposit and the advance. Pure; every amount is whole rupees. The drawer, the bag
// page, the shared-picks panel and the WhatsApp message all read this one function, so they can't
// disagree.
//
// Counted pieces are the bag's available pieces. A booked-out piece is listed in `bookedOut`, adds
// nothing to any total, never gets a set price, and blocks sending (booking-validation.ts).

export interface EstimateDates {
  collect: IsoDate | null;
  return: IsoDate | null;
}

export interface EstimateLine {
  code: string;
  rent: number;
  /** extraDays × the piece's extra-day rent. */
  extra: number;
  deposit: number;
}

export interface AppliedSet {
  slug: string;
  name: string;
  /** The look's pieces at their own rent, minus its set price. Always positive (validated). */
  saving: number;
}

export interface LookHint {
  lookSlug: string;
  lookName: string;
  /** The one missing piece, available and not in the bag. */
  code: string;
  name: string;
  saving: number;
  /**
   * How much adding the piece changes the estimated rent: piece.rent − saving for a plain 3-day
   * bag (review finding 20). It is worked out by estimating the bag with the piece added, so extra
   * days and a set price that another look would lose are counted too. Negative when the total drops.
   */
  delta: number;
}

export interface Estimate {
  /** Collect to return, both ends counted; booking.rentalDays until both dates are set. */
  days: number;
  extraDays: number;
  /** A span shorter than the rental period still pays for the whole period. */
  minimumApplies: boolean;
  /** Counted pieces only, in bag order. */
  lines: EstimateLine[];
  /** Booked-out codes, in bag order. */
  bookedOut: string[];
  baseRent: number;
  extraRent: number;
  sets: AppliedSet[];
  rentTotal: number;
  deposit: number;
  advance: number;
  hint: LookHint | null;
}

/** What estimate() reads from the catalog, so the checks can pass a modified copy. */
export type EstimateCatalog = Pick<Catalog, "pieces" | "looks"> & { site: { booking: Catalog["site"]["booking"] } };

/**
 * The advance to block the dates. The integer multiply comes first (review finding 21): at 35%,
 * 1,170 × 35 / 100 is exactly 409.5 and rounds to ₹410, where 1,170 × 0.35 is 409.49999… and
 * would give ₹409.
 */
export function advanceFor(rentTotal: number, advancePercent: number): number {
  return Math.round((rentTotal * advancePercent) / 100);
}

/** Collect to return with both ends counted (12 Feb → 14 Feb is 3), or the rental period while the dates are incomplete. */
function spanDays(dates: EstimateDates, rentalDays: number): number {
  const { collect, return: ret } = dates;
  if (!isIsoDate(collect) || !isIsoDate(ret) || ret < collect) return rentalDays;
  return daysBetween(collect, ret) + 1;
}

interface Totals {
  lines: EstimateLine[];
  baseRent: number;
  extraRent: number;
  sets: AppliedSet[];
  rentTotal: number;
  deposit: number;
}

const sum = (values: number[]): number => values.reduce((a, b) => a + b, 0);

/**
 * The totals for a list of counted pieces. Set prices: walk the looks in catalog order and apply a
 * look when it has a set price, every one of its pieces is counted, and none of them was used by a
 * look applied earlier (design 6.3).
 */
function totals(counted: readonly Piece[], extraDays: number, catalog: EstimateCatalog, byCode: ReadonlyMap<string, Piece>): Totals {
  const lines = counted.map((p) => ({ code: p.code, rent: p.rent, extra: extraDays * p.extraDayRent, deposit: p.deposit }));
  const baseRent = sum(lines.map((l) => l.rent));
  const extraRent = sum(lines.map((l) => l.extra));
  const inBag = new Set(counted.map((p) => p.code));
  const used = new Set<string>();
  const sets: AppliedSet[] = [];
  for (const look of catalog.looks) {
    if (look.setRent === undefined) continue;
    if (!look.pieces.every((code) => inBag.has(code)) || look.pieces.some((code) => used.has(code))) continue;
    for (const code of look.pieces) used.add(code);
    const own = sum(look.pieces.map((code) => byCode.get(code)?.rent ?? 0));
    sets.push({ slug: look.slug, name: look.name, saving: own - look.setRent });
  }
  return { lines, baseRent, extraRent, sets, rentTotal: baseRent + extraRent - sum(sets.map((s) => s.saving)), deposit: sum(lines.map((l) => l.deposit)) };
}

/**
 * The hint (design 6.3): the first look in catalog order with a set price whose pieces are all
 * counted but one, where that piece is available and not in the bag, and adding it would really
 * apply the look's set price. It never names a booked-out piece.
 */
function lookHint(counted: readonly Piece[], extraDays: number, catalog: EstimateCatalog, byCode: ReadonlyMap<string, Piece>, rentTotal: number): LookHint | null {
  const inBag = new Set(counted.map((p) => p.code));
  for (const look of catalog.looks) {
    if (look.setRent === undefined) continue;
    const missing = look.pieces.filter((code) => !inBag.has(code));
    if (missing.length !== 1) continue;
    const piece = byCode.get(missing[0]);
    // A piece in the bag that isn't counted is booked out; so is an unavailable one outside it.
    if (!piece || !piece.available) continue;
    const next = totals([...counted, piece], extraDays, catalog, byCode);
    const set = next.sets.find((s) => s.slug === look.slug);
    if (!set) continue; // an earlier look would keep one of its pieces
    return { lookSlug: look.slug, lookName: look.name, code: piece.code, name: piece.name, saving: set.saving, delta: next.rentTotal - rentTotal };
  }
  return null;
}

/** The estimate for the bag's codes, in bag order, and its dates (design 6.3). */
export function estimate(codes: readonly string[], dates: EstimateDates, catalog: EstimateCatalog): Estimate {
  const { rentalDays, advancePercent } = catalog.site.booking;
  const byCode = new Map(catalog.pieces.map((p) => [p.code, p]));
  const seen = new Set<string>();
  const counted: Piece[] = [];
  const bookedOut: string[] = [];
  for (const code of codes) {
    const piece = byCode.get(code);
    if (!piece || seen.has(code)) continue;
    seen.add(code);
    if (piece.available) counted.push(piece);
    else bookedOut.push(code);
  }
  const days = spanDays(dates, rentalDays);
  const extraDays = Math.max(0, days - rentalDays);
  const t = totals(counted, extraDays, catalog, byCode);
  return {
    days,
    extraDays,
    minimumApplies: days < rentalDays,
    ...t,
    bookedOut,
    advance: advanceFor(t.rentTotal, advancePercent),
    hint: lookHint(counted, extraDays, catalog, byCode, t.rentTotal),
  };
}

export interface EstimateRow {
  key: string;
  label: string;
  /** Rupees. For a "saving" row, the amount taken off. */
  amount: number;
  kind: "plain" | "saving" | "total";
}

/**
 * The estimate panel's rows, in the order of design 6.3. The first label names the period baseRent
 * pays for, which is always booking.rentalDays, never the span of the dates.
 */
export function estimateRows(est: Estimate, booking: Catalog["site"]["booking"]): EstimateRow[] {
  const { rentalDays, advancePercent } = booking;
  const rows: EstimateRow[] = [
    {
      key: "rent",
      label: est.minimumApplies ? fill(copy.bag.estimate.rentMin, { rentalDays }) : plural(rentalDays, ...copy.bag.estimate.rent),
      amount: est.baseRent,
      kind: "plain",
    },
  ];
  if (est.extraDays > 0) rows.push({ key: "extra", label: plural(est.extraDays, ...copy.bag.estimate.extra), amount: est.extraRent, kind: "plain" });
  for (const set of est.sets) rows.push({ key: `set-${set.slug}`, label: fill(copy.bag.estimate.set, { look: set.name }), amount: set.saving, kind: "saving" });
  rows.push(
    { key: "total", label: copy.bag.estimate.total, amount: est.rentTotal, kind: "total" },
    { key: "deposit", label: copy.bag.estimate.deposit, amount: est.deposit, kind: "plain" },
    { key: "advance", label: fill(copy.bag.estimate.advance, { advancePercent }), amount: est.advance, kind: "plain" },
  );
  return rows;
}

/** bag.lookHint with the sign of the change spelled out (review finding 20). */
export function hintText(hint: LookHint): string {
  const values = { piece: hint.name, look: hint.lookName, delta: groupINR(Math.abs(hint.delta)) };
  if (hint.delta > 0) return fill(copy.bag.lookHint.more, values);
  if (hint.delta < 0) return fill(copy.bag.lookHint.less, values);
  return fill(copy.bag.lookHint.same, values);
}
