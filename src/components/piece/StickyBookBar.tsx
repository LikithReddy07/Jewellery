import { useRef } from "react";
import { AnimatePresence, m } from "framer-motion";
import { site } from "../../config/catalog";
import type { Piece } from "../../config/content.types";
import { copy, fill, plural } from "../../lib/copy";
import { groupINR } from "../../lib/money";
import { ease, useCalmMotion } from "../../lib/motion";
import { useBag } from "../../state/bag-context";
import { useUi } from "../../state/ui-context";
import { BottomBarSlot } from "../layout/BottomBarSlot";
import { buttonClass } from "../ui/button-styles";
import { ExternalLink } from "../ui/ExternalLink";
import { IconCheck, IconPlus, IconWhatsApp } from "../ui/icons";
import { useAskLink } from "./use-ask-link";

// The sticky booking bar on piece pages below 1024px (design 7.2 moment 9, 6.9). It is the page's
// action bar in the BottomStack, so it sits on the tab bar, and on the bottom edge while a text
// field has focus; it never sets its own bottom offset. It rises in (y: 100% → 0, 320ms) on mount;
// that y is its own, separate from the stack's.
// - Left: "₹{rent} · {days}" and "Deposit ₹{d}".
// - Right: a 48px Add / In-bag button and "Book on WhatsApp", which adds the piece when needed and
//   opens the bag. Below 480px the primary is a compact pill, the WhatsApp glyph and "Book", with
//   "Book on WhatsApp" as its accessible name, so the bar fits 360px (review finding 3; the review
//   said 430px, but there the full pill left the price 75px and cut it, measured).
// - A booked-out piece gets "Ask about this piece" instead, compact ("Ask") below 480px too.
// - + flies a 40px kasu coin from the bar into the tab bar's Bag (7.2 moment 6); once the piece is
//   in the bag it opens the drawer at the items. "Book on WhatsApp" adds the piece without a
//   flight, since the drawer opens over everything at once, scrolled to "01 Your function" with
//   focus on the first empty field (6.9).

export function StickyBookBar({ piece }: { piece: Piece }) {
  const bag = useBag();
  const { flyToBag, openBag } = useUi();
  const calm = useCalmMotion();
  const ask = useAskLink(piece);
  const addButton = useRef<HTMLButtonElement>(null);
  const inBag = bag.has(piece.code);
  const days = plural(site.booking.rentalDays, ...copy.piece.days);

  const add = () => {
    if (bag.add(piece.code) === "added") flyToBag(addButton.current);
  };

  return (
    <BottomBarSlot>
      {/* Its own presence boundary: the page fade skips the first page's enter (initial={false}
          on its AnimatePresence, which every motion component inside would inherit), but the bar
          rises in on every mount, a shared link's first load included. */}
      <AnimatePresence>
        <m.div
          key="bar"
          data-surface="dark"
          className="action-bar book-bar"
          initial={calm ? false : { y: "100%" }}
          animate={{ y: 0 }}
          transition={{ duration: 0.32, ease: ease.out }}
        >
          <div className="book-bar-price">
            <p className="t-price text-ivory">{fill(copy.piece.barPrice, { rent: groupINR(piece.rent), days })}</p>
            <p className="t-small text-cream-2">{fill(copy.piece.barDeposit, { deposit: groupINR(piece.deposit) })}</p>
          </div>
          {piece.available ? (
            <>
              <button
                ref={addButton}
                type="button"
                className="book-bar-add"
                data-in-bag={inBag || undefined}
                aria-label={inBag ? copy.piece.inBag : copy.piece.add}
                onClick={inBag ? () => openBag() : add}
              >
                {inBag ? <IconCheck size={22} /> : <IconPlus size={22} />}
              </button>
              <button
                type="button"
                className={buttonClass({ className: "book-bar-cta book-bar-book" })}
                aria-label={copy.piece.book}
                onClick={() => {
                  if (!bag.has(piece.code)) bag.add(piece.code);
                  openBag("form");
                }}
              >
                <span className="btn-label">
                  <IconWhatsApp size={20} />
                  <span className="cta-short">{copy.piece.bookShort}</span>
                  <span className="cta-full">{copy.piece.book}</span>
                </span>
              </button>
            </>
          ) : (
            <ExternalLink href={ask} aria-label={copy.piece.ask} className={buttonClass({ className: "book-bar-cta book-bar-ask" })}>
              <span className="btn-label">
                <IconWhatsApp size={20} />
                <span className="cta-short">{copy.piece.askShort}</span>
                <span className="cta-full">{copy.piece.ask}</span>
              </span>
            </ExternalLink>
          )}
        </m.div>
      </AnimatePresence>
    </BottomBarSlot>
  );
}
