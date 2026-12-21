import { useRef } from "react";
import { useNavigate } from "react-router";
import type { Piece } from "../../config/content.types";
import { site } from "../../config/catalog";
import { BADGE_LABELS } from "../../config/vocab";
import { copy, fill, plural } from "../../lib/copy";
import { cx } from "../../lib/cx";
import { SIZES } from "../../lib/images";
import { useBag } from "../../state/bag-context";
import type { SaveResult } from "../../state/saved-store";
import { useUi } from "../../state/ui-context";
import { Badge } from "../ui/Badge";
import { HeartButton } from "../ui/HeartButton";
import { IconCheck, IconPlus } from "../ui/icons";
import { PageLink } from "../ui/PageLink";
import { Picture } from "../ui/Picture";
import { Price } from "../ui/Price";

// The piece card (design 1.8). An arch-top 4:5 photo on a sandal-2 ground; the heart in the top
// right, in the corner the arch leaves free; the add button at the bottom right of the photo and
// the badges at its top left. Under the photo: the code, the name, the local names and the price
// for the rental period. The name is the card's one link, stretched over the whole card, so the
// photo opens the piece too while the two buttons stay separate tab stops above it.
// A booked-out card shows the ruby "Booked out" badge, and its add button is disabled.

interface PieceCardProps {
  piece: Piece;
  /** "light" on ivory, "dark" on noir (the same layout in ivory and cream-2). */
  tone?: "light" | "dark";
  /** Adding from an occasion or look page fills the bag's occasion while it is empty (design 6.9). */
  occasion?: string;
  onToggleSaved?: (result: SaveResult) => void;
  className?: string;
}

export function PieceCard({ piece, tone = "light", occasion, onToggleSaved, className }: PieceCardProps) {
  const bag = useBag();
  const { flyToBag } = useUi();
  const navigate = useNavigate();
  const photo = useRef<HTMLDivElement>(null);
  const inBag = bag.has(piece.code);
  const dark = tone === "dark";

  const onAdd = () => {
    // Until the drawer arrives (build increment 8), the bag opens as its page.
    if (inBag) navigate("/bag/");
    else if (bag.add(piece.code, { occasion }) === "added") flyToBag(photo.current, piece.code);
  };

  return (
    <div className={cx("piece-card group", dark ? "piece-card-dark" : "piece-card-light", className)} data-surface={dark ? "dark" : "light"}>
      {/* First in the DOM, so Tab runs top to bottom: the heart, the add button, then the link. */}
      <HeartButton piece={piece} tone={tone} className="piece-card-heart" onToggle={onToggleSaved} />
      <div ref={photo} className="relative">
        <Picture photo={piece.photos[0]} sizes={SIZES.grid} tone={tone} className="arch block aspect-[4/5] w-full" />
        {(!piece.available || piece.badges.length > 0) && (
          <div className="piece-card-badges">
            {!piece.available && <Badge tone="bookedOut">{copy.piece.bookedOutBadge}</Badge>}
            {piece.badges.map((b) => (
              <Badge key={b}>{BADGE_LABELS[b]}</Badge>
            ))}
          </div>
        )}
        <button
          type="button"
          className="piece-card-add"
          data-in-bag={inBag || undefined}
          disabled={!piece.available}
          aria-label={fill(inBag ? copy.piece.inBagNamed : copy.piece.addNamed, { name: piece.name })}
          onClick={onAdd}
        >
          {inBag ? <IconCheck size={20} /> : <IconPlus size={20} />}
        </button>
      </div>

      <PageLink to={`/${piece.path}`} className="piece-card-link">
        <span className={cx("t-label block", dark ? "text-cream-2" : "text-ink-2")}>{piece.code}</span>
        <span className={cx("t-card mt-s2 block text-balance", dark ? "text-ivory" : "text-ink")}>{piece.name}</span>
        {piece.localNames.length > 0 && (
          <span className={cx("t-small mt-s1 block", dark ? "text-cream-2" : "text-ink-2")}>{piece.localNames.join(" · ")}</span>
        )}
      </PageLink>
      <p className="mt-s3 flex items-baseline gap-s2">
        <Price amount={piece.rent} className={cx("t-price", dark ? "text-gold-ink" : "text-ink")} />
        <span className={cx("t-small", dark ? "text-cream-2" : "text-ink-2")}>{plural(site.booking.rentalDays, ...copy.piece.perDays)}</span>
      </p>
    </div>
  );
}
