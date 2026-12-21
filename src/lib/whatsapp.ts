import type { IsoDate, Piece } from "../config/content.types.ts";
import { formatLong } from "./dates.ts";
import { formatINR } from "./money.ts";

// WhatsApp click-to-chat links (design 6.6). Pure. The number is contact.whatsapp, which the build
// validated as digits only, so it needs no encoding; the text is always percent-encoded. The
// booking message arrives with the bag.

export function waUrl(number: string, text: string): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

/** The general enquiry: header, menu, footer, final CTA and 404. */
export function enquiryText(brand: string): string {
  return `Hi ${brand}! I have a function coming up and would like some help choosing jewellery.`;
}

/**
 * "Ask about this piece" on the piece page and the booked-out sticky bar (design 6.6). It needs no
 * form: the piece, its rent, the bag's function date when there is one, and the page's link.
 */
export function askText(
  brand: string,
  piece: Pick<Piece, "name" | "code" | "rent" | "path">,
  siteUrl: string,
  functionDate: IsoDate | null,
): string {
  const lines = [`Hi ${brand}! I'd like to ask about ${piece.name} (${piece.code}) · ${formatINR(piece.rent)}.`];
  if (functionDate !== null) lines.push(`My function is on ${formatLong(functionDate)}.`);
  lines.push(`${siteUrl}${piece.path}`);
  return lines.join("\n");
}

/** The Visit page's "Book a trial visit". */
export function trialVisitText(brand: string): string {
  return `Hi ${brand}! I'd like to visit the studio to try some pieces.`;
}
