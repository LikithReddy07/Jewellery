import type { Catalog, Look, LookOffer } from "../config/content.types.ts";
import { copy, fill, plural } from "./copy.ts";
import { groupINR } from "./money.ts";

// A look's current offer (design 6.10). Every look surface renders this one result: the home look
// cards and pills, the Looks index, occasion pages, the look page and the look's link-preview
// description, so they can't disagree. Pure.

/**
 * - `set`: every piece is available and the look has a set price.
 * - `plain`: every piece is available and there is no set price.
 * - `partial`: some pieces are booked out. No set price and no total.
 * - `out`: every piece is booked out.
 * `free` and `out` keep the look's own piece order.
 */
export function lookOffer(look: Look, catalog: Pick<Catalog, "pieces">): LookOffer {
  const available = new Map(catalog.pieces.map((p) => [p.code, p.available]));
  const free: string[] = [];
  const out: string[] = [];
  for (const code of look.pieces) (available.get(code) === true ? free : out).push(code);

  if (out.length === 0) {
    if (look.setRent !== undefined) {
      return { kind: "set", setRent: look.setRent, total: look.totalRent, saving: look.totalRent - look.setRent, free };
    }
    return { kind: "plain", total: look.totalRent, free };
  }
  if (free.length === 0) return { kind: "out", out };
  return { kind: "partial", free, out };
}

/** The offer's headline in one line: "₹3,299 for the set", "₹1,848 for 2 pieces", "1 of 2 pieces free right now". */
export function offerHeadline(look: Look, offer: LookOffer): string {
  switch (offer.kind) {
    case "set":
      return fill(copy.look.setPrice, { setRent: groupINR(offer.setRent) });
    case "plain":
      return fill(plural(look.pieces.length, ...copy.look.noSet), { total: groupINR(offer.total) });
    case "partial":
      return fill(copy.look.partial, { free: offer.free.length, count: look.pieces.length });
    case "out":
      return copy.look.allOut;
  }
}
