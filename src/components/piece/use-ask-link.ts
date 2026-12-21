import { site } from "../../config/catalog";
import type { Piece } from "../../config/content.types";
import { askText, waUrl } from "../../lib/whatsapp";
import { useBag } from "../../state/bag-context";

/**
 * The wa.me link for "Ask about this piece" (design 6.6). It carries the bag's function date when
 * the visitor has set one, so it is built from the bag on every render. Nothing in it is personal.
 */
export function useAskLink(piece: Piece): string {
  const { state } = useBag();
  return waUrl(site.contact.whatsapp, askText(site.brand.name, piece, site.siteUrl, state.functionDate));
}
