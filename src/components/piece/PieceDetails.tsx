import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { occasionBySlug, site } from "../../config/catalog";
import type { Collection, Piece, Stone } from "../../config/content.types";
import { BADGE_LABELS, STONE_LABELS } from "../../config/vocab";
import { copy, fill, plural } from "../../lib/copy";
import { cx } from "../../lib/cx";
import { groupINR } from "../../lib/money";
import { LAPTOP, matchesNow } from "../../lib/useMediaQuery";
import { useBag } from "../../state/bag-context";
import { useUi } from "../../state/ui-context";
import { Magnetic } from "../cursor/Magnetic";
import { PageTitle } from "../layout/PageTitle";
import { KasuCoin } from "../motifs/KasuCoin";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { buttonClass } from "../ui/button-styles";
import { ChipLink } from "../ui/Chip";
import { ExternalLink } from "../ui/ExternalLink";
import { HeartButton } from "../ui/HeartButton";
import { IconCheck, IconPlus, IconWhatsApp } from "../ui/icons";
import { PageLink } from "../ui/PageLink";
import { Price } from "../ui/Price";
import { useAskLink } from "./use-ask-link";

// The piece's details (design 1.10 Piece), in the laptop column order of review finding 5: the
// collection kicker, the name, the local names, the code and badges, the price block, the actions,
// the "Cleaned and sealed" row, then Suits, stones, What's included, the description and the photo
// credit. So Add to bag sits on the first screen at 1280×800 even for a 10-piece set.
// - Laptop: one column, sticky under the header only while all of it fits 100vh − header − 40px
//   (a ResizeObserver checks); otherwise it scrolls with the page.
// - Tablet: the first group on the left (5 columns) and the second on the right (3 columns).
// - Phone: stacked. Add to bag and Book live in the sticky booking bar below 1024px, so the page's
//   own actions are the heart and Ask about this piece.

const STICKY_ROOM = 40;

/** Stone swatches, spelled out in full so Tailwind's content scan keeps the classes. */
const STONE_CLASS: Record<Stone, string> = {
  ruby: "stone-ruby",
  emerald: "stone-emerald",
  pearl: "stone-pearl",
  white: "stone-white",
  multi: "stone-multi",
};

/** True on laptops while `el` fits the room under the sticky header (review finding 5). */
function useFitsUnderHeader(ref: RefObject<HTMLElement | null>): boolean {
  const [fits, setFits] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const check = () => {
      if (!matchesNow(LAPTOP)) {
        setFits(false);
        return;
      }
      const header = document.querySelector<HTMLElement>(".site-header")?.offsetHeight ?? 0;
      setFits(el.offsetHeight <= window.innerHeight - header - STICKY_ROOM);
    };
    check();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(check);
    observer?.observe(el);
    window.addEventListener("resize", check);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", check);
    };
  }, [ref]);
  return fits;
}

/** "₹{rent} for 3 days" → " for 3 days": the amount renders through <Price display>. */
function rentSuffix(days: number): string {
  return plural(days, ...copy.piece.rentLine).split("{rent}")[1] ?? "";
}

interface PieceDetailsProps {
  piece: Piece;
  collection?: Collection;
}

export function PieceDetails({ piece, collection }: PieceDetailsProps) {
  const bag = useBag();
  const { flyToBag, openBag } = useUi();
  const ask = useAskLink(piece);
  const root = useRef<HTMLDivElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const sticky = useFitsUnderHeader(root);
  const days = site.booking.rentalDays;
  const inBag = bag.has(piece.code);
  const occasions = piece.matchedOccasions.flatMap((slug) => occasionBySlug(slug) ?? []);
  const credits = [...new Set(piece.photos.flatMap((p) => (p.credit ? [p.credit] : [])))];
  const askLabel = (
    <span className="btn-label">
      <IconWhatsApp size={20} />
      {copy.piece.ask}
    </span>
  );

  return (
    <div ref={root} className="piece-details-col" data-sticky={sticky || undefined}>
      <div className="piece-primary">
        {collection && (
          // relative: the name's Bodoni glyphs overhang the h1's box by about 8px, and without it
          // they would take the bottom of this 44px link's hit area (design 1.7 touch).
          <PageLink to={`/${collection.path}`} className="t-label relative inline-flex min-h-[44px] items-center text-maroon-ink hover:underline">
            {collection.name}
          </PageLink>
        )}
        <PageTitle className="t-title text-ink">{piece.name}</PageTitle>
        {piece.localNames.length > 0 && <p className="t-heading mt-s2 font-display italic text-ink-2">{piece.localNames.join(" · ")}</p>}
        <div className="mt-s4 flex flex-wrap items-center gap-s2">
          <span className="t-label inline-flex h-[26px] items-center rounded-pill px-s3 text-ink-2 shadow-[inset_0_0_0_1px_rgb(26_20_16_/_0.25)]">
            {piece.code}
          </span>
          {!piece.available && <Badge tone="bookedOut">{copy.piece.bookedOutBadge}</Badge>}
          {piece.badges.map((b) => (
            <Badge key={b} tone="ivory">
              {BADGE_LABELS[b]}
            </Badge>
          ))}
        </div>

        <div className="piece-price mt-s6">
          <p className="flex flex-wrap items-baseline gap-x-s2 text-ink">
            <Price amount={piece.rent} display className="t-title" />
            <span className="t-body text-ink-2">{rentSuffix(days)}</span>
          </p>
          <span aria-hidden="true" className="hairline-ink mt-s4 opacity-50" />
          <p className="t-small mt-s4 text-ink-2">{fill(copy.piece.extraLine, { extra: groupINR(piece.extraDayRent) })}</p>
          <p className="t-small mt-s1 text-ink-2">
            {fill(copy.piece.depositLine, { deposit: groupINR(piece.deposit) })}{" "}
            {/* The separator travels with the link, so a narrow line never ends on a lone "·". */}
            <span className="whitespace-nowrap">
              ·{" "}
              <PageLink to="/how-it-works/#deposit" className="link-light">
                {copy.pages.depositsLink}
              </PageLink>
            </span>
          </p>
        </div>

        {piece.available ? (
          <div className="piece-actions mt-s6">
            <div className="piece-actions-add">
              {inBag ? (
                <Button surface="light" block icon={<IconCheck size={20} />} onClick={() => openBag()}>
                  {copy.piece.inBag}
                </Button>
              ) : (
                // The page's primary action is magnetic on laptops with a mouse (design 7.2 moment 8).
                <Magnetic className="magnetic-block">
                  <Button
                    ref={addButton}
                    surface="light"
                    block
                    icon={<IconPlus size={20} />}
                    onClick={() => {
                      // The gallery's photo flies into the bag (design 7.2 moment 6); without one, a coin from the button.
                      if (bag.add(piece.code) === "added") flyToBag(document.querySelector(".piece-stage-photo[data-current] img") ?? addButton.current);
                    }}
                  >
                    {copy.piece.add}
                  </Button>
                </Magnetic>
              )}
            </div>
            <HeartButton piece={piece} className="heart-btn-ringed" />
            <ExternalLink href={ask} className={buttonClass({ variant: "secondary", surface: "light", className: "piece-actions-ask" })}>
              {askLabel}
            </ExternalLink>
          </div>
        ) : (
          <div className="mt-s6">
            <p className="t-body text-ink-2">{copy.piece.bookedOut}</p>
            <div className="piece-actions mt-s4" data-out="">
              <HeartButton piece={piece} className="heart-btn-ringed" />
              <ExternalLink href={ask} className={buttonClass({ surface: "light", className: "piece-actions-ask" })}>
                {askLabel}
              </ExternalLink>
            </div>
          </div>
        )}

        <ul className="piece-assurances t-small mt-s5 text-ink-2">
          {copy.piece.assurances.map((line) => (
            <li key={line}>
              <KasuCoin size={16} tone="ink" />
              {line}
            </li>
          ))}
        </ul>
      </div>

      <div className="piece-secondary space-y-s7">
        {occasions.length > 0 && (
          <div>
            <h2 className="t-label text-ink-2">{copy.piece.suits}</h2>
            <ul className="mt-s3 flex flex-wrap gap-s2">
              {occasions.map((o) => (
                <li key={o.slug}>
                  <ChipLink to={`/${o.path}`}>{o.name}</ChipLink>
                </li>
              ))}
            </ul>
          </div>
        )}
        {piece.stones.length > 0 && (
          <div>
            <h2 className="t-label text-ink-2">{copy.piece.stones}</h2>
            <ul className="mt-s3 flex flex-wrap gap-x-s5 gap-y-s2">
              {piece.stones.map((stone) => (
                <li key={stone} className="t-small inline-flex min-h-[28px] items-center gap-s2 text-ink">
                  <span aria-hidden="true" className={cx("stone-swatch", STONE_CLASS[stone])} />
                  {STONE_LABELS[stone]}
                </li>
              ))}
            </ul>
          </div>
        )}
        {piece.includes.length > 0 && (
          <div>
            <h2 className="t-label text-ink-2">{copy.piece.includes}</h2>
            <ul className="piece-includes t-small mt-s3 text-ink" data-long={piece.includes.length > 4 || undefined}>
              {piece.includes.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        )}
        <p className="t-body max-w-measure text-ink-2">{piece.description}</p>
        {credits.length > 0 && <p className="t-small text-ink-2">{credits.join(" · ")}</p>}
      </div>
    </div>
  );
}
