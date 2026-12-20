import type { Catalog, Look, LookOffer } from "../config/content.types.ts";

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
