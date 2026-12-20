import type { Piece } from "../../config/content.types";
import { site } from "../../config/catalog";
import { copy, plural } from "../../lib/copy";
import { SIZES } from "../../lib/images";
import { Badge } from "../ui/Badge";
import { PageLink } from "../ui/PageLink";
import { Picture } from "../ui/Picture";
import { Price } from "../ui/Price";

/**
 * A plain piece tile for the page stubs (design 1.8 Piece card, without the heart and add buttons):
 * the arch photo, the code, the name, the local names and the rent. The catalogue increment
 * replaces it with PieceCard.
 */
export function PieceTile({ piece }: { piece: Piece }) {
  return (
    <PageLink to={`/${piece.path}`} className="group block">
      <span className="relative block">
        <Picture photo={piece.photos[0]} sizes={SIZES.grid} className="arch block aspect-[4/5] w-full" />
        {!piece.available && (
          <Badge tone="bookedOut" className="absolute left-s3 top-[28%]">
            {copy.piece.bookedOutBadge}
          </Badge>
        )}
      </span>
      <span className="t-label mt-s4 block text-ink-2">{piece.code}</span>
      <span className="t-card mt-s2 block text-ink">{piece.name}</span>
      {piece.localNames.length > 0 && <span className="t-small mt-s1 block text-ink-2">{piece.localNames.join(" · ")}</span>}
      <span className="mt-s3 flex items-baseline gap-s2">
        <Price amount={piece.rent} className="t-price text-ink" />
        <span className="t-small text-ink-2">{plural(site.booking.rentalDays, ...copy.piece.perDays)}</span>
      </span>
    </PageLink>
  );
}
