import type { Catalog } from "../config/content.types.ts";
import { CODE_RE } from "./codes.ts";

// "Share with family" links (design 6.8). Pure. A link carries piece codes only: never a name, a
// phone number, an area, a note or a date. Codes match CODE_RE, so they need no encoding.

/** The first 20 codes of a link are read; the bag holds at most 20 too. */
export const SHARE_LIMIT = 20;
/** A longer ?items value isn't read at all. */
export const ITEMS_MAX_LENGTH = 400;

export function shareLink(siteUrl: string, codes: readonly string[]): string {
  return `${siteUrl}bag/?items=${codes.join(",")}`;
}

/** The share sheet's title; its text is the title and a colon, with the link as the url. */
export function shareTitle(brand: string): string {
  return `Picks from ${brand}`;
}

/** The text for a WhatsApp share with no number, where WhatsApp asks which chat it goes to. */
export function shareText(brand: string, link: string): string {
  return `${shareTitle(brand)}: ${link}`;
}

export interface SharedItems {
  /** Known codes, in link order, each once. */
  valid: string[];
  /** Parts that aren't a code at all (wrong case, spaces, junk). */
  malformed: number;
  /** Well-formed codes that aren't in the catalogue. */
  unknown: number;
  /** Parts after the 20th, never read. */
  overLimit: number;
  /** The value was over 400 characters, so nothing was read. */
  tooLong: boolean;
}

/**
 * Reads `?items` (design 6.8). null means there is no shared panel. Nothing is trimmed, so a part
 * with spaces is malformed; a repeat is skipped silently. URLSearchParams has already decoded %2C.
 */
export function parseItemsParam(raw: string | null, catalog: Pick<Catalog, "pieces">): SharedItems | null {
  if (raw === null) return null;
  const result: SharedItems = { valid: [], malformed: 0, unknown: 0, overLimit: 0, tooLong: false };
  if (raw.length > ITEMS_MAX_LENGTH) return { ...result, tooLong: true };
  const known = new Set(catalog.pieces.map((p) => p.code));
  const parts = raw.split(",");
  for (const part of parts.slice(0, SHARE_LIMIT)) {
    if (!CODE_RE.test(part)) result.malformed++;
    else if (!known.has(part)) result.unknown++;
    else if (!result.valid.includes(part)) result.valid.push(part);
  }
  result.overLimit = Math.max(0, parts.length - SHARE_LIMIT);
  return result;
}

/**
 * The count for shared.notice (review finding 19): malformed and unknown codes only. Codes past the
 * 20th may well be available, so they get the shared.limit line and nothing else.
 */
export function unavailableCount(items: SharedItems): number {
  return items.malformed + items.unknown;
}
