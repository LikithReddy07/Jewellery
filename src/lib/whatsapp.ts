import type { IsoDate, Piece } from "../config/content.types.ts";
import { formatLong } from "./dates.ts";
import { formatINR } from "./money.ts";

// WhatsApp click-to-chat links (design 6.6). Pure. The number is contact.whatsapp, which the build
// validated as digits only, so it needs no encoding; the text is always percent-encoded.
//
// Personal data in a URL (review finding 23). The project's rules keep names and notes out of
// query strings, and this is the one recorded exception: click-to-chat has to carry the message in
// `?text=`, so the booking link holds the visitor's name, area and note (brief, PLAN 3). To keep
// that exposure to the one place it must go:
// - the link is built on demand from a validated BookingRequest, at the moment Send is pressed;
// - it is opened directly through openExternal() (rel="noopener noreferrer", and the page's
//   no-referrer policy), so no Referer carries it anywhere;
// - it is never logged, never stored (only bag codes, the occasion and dates reach localStorage),
//   and never rendered into the page as a link.
// On laptops the wa.me URL still lands in the browser's history, which is inherent to the link.
// The README records this exception.

export function waUrl(number: string, text: string): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

/** wa.me with no number: WhatsApp asks which chat the text goes to (Share with family, design 6.8). */
export function waShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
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

/**
 * The home picker's "Ask us for {occasion}" tile (review finding 9). The occasion's bookingPhrase
 * finishes the sentence, as it does in the booking message: "… for my mehendi and haldi."
 */
export function occasionEnquiryText(brand: string, bookingPhrase: string): string {
  return `Hi ${brand}! I'd like some help choosing jewellery for ${bookingPhrase}.`;
}

/** The Visit page's "Book a trial visit". */
export function trialVisitText(brand: string): string {
  return `Hi ${brand}! I'd like to visit the studio to try some pieces.`;
}
