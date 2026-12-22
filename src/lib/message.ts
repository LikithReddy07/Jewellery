import type { Catalog } from "../config/content.types.ts";
import { OTHER_OCCASION } from "../state/bag-store.ts";
import type { BookingRequest } from "./booking-validation.ts";
import { formatLong, formatShort } from "./dates.ts";
import { estimate } from "./estimate.ts";
import { formatINR } from "./money.ts";
import { shareLink } from "./share-link.ts";
import { waUrl } from "./whatsapp.ts";

// The booking message (design 6.5): PLAN.md section 3's example, plus one URL line per piece, as
// the brief asks. Extra-day and set-price lines appear only when they apply. Pure. Lines join with
// "\n" and the bullet is U+00B7. The items and totals come from estimate(), and validateBooking()
// has already refused a bag with a booked-out piece, so the message never mentions one.

/**
 * The length guard (review finding 33). When the whole wa.me link would be longer than this, the
 * per-piece URL lines give way to one "See them all" link. 8,000 characters is a heuristic chosen
 * to stay well inside what browsers and WhatsApp handle in a URL, not a documented WhatsApp limit:
 * WhatsApp publishes none. Measuring the URL rather than the message matters because
 * encodeURIComponent turns ₹ or a Kannada letter into 9 characters, so two messages of the same
 * length can differ several times over once encoded.
 */
export const MESSAGE_URL_LIMIT = 8000;

export type MessageCatalog = Pick<Catalog, "pieces" | "looks" | "occasions"> & {
  site: Pick<Catalog["site"], "brand" | "siteUrl" | "contact" | "booking">;
};

function compose(request: BookingRequest, catalog: MessageCatalog, withUrls: boolean): string {
  const { site } = catalog;
  const est = estimate(request.items, { collect: request.collectDate, return: request.returnDate }, catalog);
  const byCode = new Map(catalog.pieces.map((p) => [p.code, p]));
  const occasion = request.occasion === OTHER_OCCASION ? undefined : catalog.occasions.find((o) => o.slug === request.occasion);

  const lines = [`Hi ${site.brand.name}! I'd like to book these for ${occasion?.bookingPhrase ?? "my function"}.`, ""];
  est.lines.forEach((line, i) => {
    const piece = byCode.get(line.code);
    if (!piece) return;
    lines.push(`${i + 1}. ${piece.name} (${piece.code}) · ${formatINR(piece.rent)}`);
    if (withUrls) lines.push(`${site.siteUrl}${piece.path}`);
  });
  if (!withUrls) lines.push(`See them all: ${shareLink(site.siteUrl, est.lines.map((l) => l.code))}`);

  lines.push(
    "",
    `Function date: ${formatLong(request.functionDate)}`,
    `Collect: ${formatShort(request.collectDate, request.functionDate)} · Return: ${formatShort(request.returnDate, request.functionDate)}`,
  );
  if (est.extraDays > 0) lines.push(`Extra days: ${est.extraDays} (+${formatINR(est.extraRent)})`);
  for (const set of est.sets) lines.push(`Set price: ${set.name} (\u2212${formatINR(set.saving)})`);
  lines.push(request.handover === "delivery" ? `Home delivery to ${request.area ?? ""}` : "Pickup in person");
  lines.push(`Estimated rent ${formatINR(est.rentTotal)} · Refundable deposit ${formatINR(est.deposit)}`);
  lines.push(`Name: ${request.name}`);
  if (request.note !== null) lines.push(`Note: ${request.note}`);
  return lines.join("\n");
}

export function buildBookingMessage(request: BookingRequest, catalog: MessageCatalog): string {
  const full = compose(request, catalog, true);
  if (waUrl(catalog.site.contact.whatsapp, full).length <= MESSAGE_URL_LIMIT) return full;
  return compose(request, catalog, false);
}
