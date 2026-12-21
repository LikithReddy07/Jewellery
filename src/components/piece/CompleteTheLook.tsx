import type { ReactNode } from "react";
import type { Collection, Piece } from "../../config/content.types";
import { copy, fill } from "../../lib/copy";
import { cx } from "../../lib/cx";
import { PieceCard } from "../catalogue/PieceCard";
import { ArchRow } from "../motifs/ArchRow";
import { GoldText } from "../ui/GoldText";
import { IconArrowRight } from "../ui/icons";
import { PageLink } from "../ui/PageLink";

// The piece page's two pairing rows (design 1.10 Piece, 2.4), at most 4 cards each: "Complete the
// look" in a noir band, then "More from {collection}" on ivory. Phones show the cards in 2 columns
// under the heading. From 768px they sit on a 4-column grid: 3 cards take 3 equal columns, so a
// row is never left sparse (the collection grid's rule), 2 cards sit beside the heading, and a
// single card stands centred under a centred heading (.shelf in index.css).

interface ShelfProps {
  pieces: readonly Piece[];
  tone: "light" | "dark";
  heading: ReactNode;
  aside?: ReactNode;
}

function PieceShelf({ pieces, tone, heading, aside }: ShelfProps) {
  return (
    <div className="shelf" data-count={pieces.length}>
      <div className="shelf-head">
        <div>{heading}</div>
        {aside}
      </div>
      <ul className="shelf-cards">
        {pieces.map((p) => (
          <li key={p.code}>
            <PieceCard piece={p} tone={tone} />
          </li>
        ))}
      </ul>
    </div>
  );
}

interface CompleteTheLookProps {
  piece: Piece;
  pieces: readonly Piece[];
  /** True when "More from" follows on ivory, so the band ends in an ArchRow; the footer takes noir as it is. */
  intoIvory: boolean;
}

export function CompleteTheLook({ piece, pieces, intoIvory }: CompleteTheLookProps) {
  return (
    // overflow-hidden, as on the other noir bands: the title's sheen window slides one width past
    // the title while it plays, which would otherwise widen a phone page for 1.2s.
    <section data-surface="dark" aria-labelledby="complete-look" className="surface-noir relative overflow-hidden">
      <div className={cx("wrap pt-s11 lg:pt-s12", intoIvory ? "pb-s12 lg:pb-s13" : "pb-s11 lg:pb-s12")}>
        <PieceShelf
          pieces={pieces}
          tone="dark"
          heading={
            <>
              <p className="t-label text-gold-ink">{piece.name}</p>
              <h2 id="complete-look" className="t-title mt-s3">
                <GoldText>{copy.piece.completeLook}</GoldText>
              </h2>
            </>
          }
        />
      </div>
      {intoIvory && <ArchRow surface="ivory" className="absolute inset-x-0 bottom-0" />}
    </section>
  );
}

interface MoreFromProps {
  collection: Collection;
  pieces: readonly Piece[];
  /** A hairline separates it from the details when no noir band sits between them. */
  afterDetails: boolean;
}

export function MoreFromCollection({ collection, pieces, afterDetails }: MoreFromProps) {
  return (
    <section data-surface="light" aria-labelledby="more-from" className={cx("surface-ivory", afterDetails && "border-t border-ink/10")}>
      <div className="wrap pb-s12 pt-s11 lg:pb-s13 lg:pt-s12">
        <PieceShelf
          pieces={pieces}
          tone="light"
          heading={
            <h2 id="more-from" className="t-title text-ink">
              {fill(copy.piece.more, { collection: collection.name })}
            </h2>
          }
          aside={
            <PageLink to={`/${collection.path}`} className="link-light t-small group inline-flex min-h-[44px] items-center gap-s2">
              {copy.pages.seeCollection}
              <IconArrowRight size={16} className="transition-transform duration-200 ease-out group-hover:translate-x-1" />
            </PageLink>
          }
        />
      </div>
    </section>
  );
}
