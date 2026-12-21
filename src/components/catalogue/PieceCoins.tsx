import type { Piece } from "../../config/content.types";
import { cx } from "../../lib/cx";
import { SIZES } from "../../lib/images";
import { Picture } from "../ui/Picture";

// Pieces as 48px coins (design 1.10 Home §5, Occasions index): round thumbnails in a row, each
// overlapping the last a little like a stack of kasu, with a gold hairline between them. A
// booked-out piece's coin carries a small ruby dot (6.10). Decorative: the text beside the coins
// (the look's price line, the band's piece count) already gives the count and what is free, so
// the coins are hidden from screen readers.

interface PieceCoinsProps {
  pieces: readonly Piece[];
  /** "light" on sandal cards, "dark" on noir and the occasion themes. */
  tone?: "light" | "dark";
  /** Show at most this many coins. */
  max?: number;
  className?: string;
}

export function PieceCoins({ pieces, tone = "light", max = 6, className }: PieceCoinsProps) {
  return (
    <ul aria-hidden="true" className={cx("coin-row", tone === "dark" ? "coin-row-dark" : "coin-row-light", className)}>
      {pieces.slice(0, max).map((p) => (
        <li key={p.code} className="coin">
          <Picture photo={p.photos[0]} sizes={SIZES.thumb} tone={tone} alt="" className="h-full w-full rounded-full" />
          {!p.available && <span className="coin-dot" />}
        </li>
      ))}
    </ul>
  );
}
