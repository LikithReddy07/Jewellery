import { useLayoutEffect, useRef } from "react";
import { AnimatePresence, m } from "framer-motion";
import { pieceByCode, site } from "../../config/catalog";
import { copy, fill, plural } from "../../lib/copy";
import { cx } from "../../lib/cx";
import { hintText } from "../../lib/estimate";
import { SIZES } from "../../lib/images";
import { groupINR } from "../../lib/money";
import { ease, useCalmMotion } from "../../lib/motion";
import { useBag } from "../../state/bag-context";
import { IconButton } from "../ui/IconButton";
import { IconCheck, IconClose, IconPlus, IconWarning } from "../ui/icons";
import { PageLink } from "../ui/PageLink";
import { Picture } from "../ui/Picture";
import { Price } from "../ui/Price";

// The bag's pieces (design 1.10 Bag drawer): a 64px arch thumbnail, the name as a link, the code,
// the rent for the rental period, an extra-day line while there are extra days, the deposit, and a
// 44px remove button. A booked-out row shows "Booked out" in ruby in place of its amounts: it adds
// nothing to the estimate and blocks sending until it is removed (6.9, 6.10). Removing a row moves
// focus to the next row's remove button, or the list's heading when the bag empties.

interface BagItemsProps {
  /** The heading's id is the "items" field's, so the error summary can focus it. */
  headingId: string;
  registerHeading?: (el: HTMLElement | null) => void;
  /** h2 on the bag page, h3 inside the drawer. */
  level?: "h2" | "h3";
  /** The items rule's message once it shows (a booked-out piece blocks sending), under the caption like any field's. */
  error?: string;
  className?: string;
}

export function BagItems({ headingId, registerHeading, level = "h3", error, className }: BagItemsProps) {
  const bag = useBag();
  const calm = useCalmMotion();
  const { estimate } = bag;
  const list = useRef<HTMLUListElement>(null);
  const heading = useRef<HTMLHeadingElement | null>(null);
  const pendingFocus = useRef<number | null>(null);
  const Heading = level;

  // The removed row is still fading out, so the next row is found by its code, not its position.
  useLayoutEffect(() => {
    const i = pendingFocus.current;
    if (i === null) return;
    pendingFocus.current = null;
    const next = bag.pieces[Math.min(i, bag.pieces.length - 1)];
    const target = next ? list.current?.querySelector<HTMLElement>(`[data-remove="${next.code}"]`) : null;
    (target ?? heading.current)?.focus({ preventScroll: true });
  }, [bag.pieces]);

  return (
    <div className={className}>
      <div className="bag-caption">
        <Heading
          id={headingId}
          ref={(el: HTMLHeadingElement | null) => {
            heading.current = el;
            registerHeading?.(el);
          }}
          tabIndex={-1}
          aria-describedby={error ? `${headingId}-error` : undefined}
          className="t-label text-ink-2"
        >
          {copy.bag.itemsTitle}
        </Heading>
        <span aria-hidden="true" className="hairline-ink flex-1 opacity-60" />
        <span className="t-label text-ink-2">{plural(bag.count, ...copy.pieces.count)}</span>
      </div>
      {error && (
        <p id={`${headingId}-error`} className="field-error">
          <IconWarning size={18} className="mt-px shrink-0" />
          <span>{error}</span>
        </p>
      )}
      <ul ref={list} className="bag-items">
        <AnimatePresence initial={false}>
          {bag.pieces.map((p, i) => {
            const line = estimate.lines.find((l) => l.code === p.code);
            const out = !p.available;
            return (
              <m.li
                key={p.code}
                className="bag-item"
                data-out={out || undefined}
                exit={calm ? { opacity: 0, transition: { duration: 0.12 } } : { opacity: 0, x: 16, transition: { duration: 0.18, ease: ease.in } }}
              >
                <Picture photo={p.photos[0]} sizes={SIZES.thumb} alt="" className="bag-item-thumb arch block aspect-[4/5]" />
                <div className="min-w-0">
                  <PageLink to={`/${p.path}`} className="bag-item-name t-card text-ink">
                    {p.name}
                  </PageLink>
                  <p className="t-label mt-s1 text-ink-2">{p.code}</p>
                  {out ? (
                    <p className="t-label mt-s3 text-ruby">{copy.bag.bookedOutLine}</p>
                  ) : (
                    <div className="mt-s2 space-y-px">
                      <p className="t-small text-ink">
                        <Price amount={p.rent} className="font-bold" />{" "}
                        <span className="text-ink-2">{plural(site.booking.rentalDays, ...copy.piece.perDays)}</span>
                      </p>
                      {estimate.extraDays > 0 && line && (
                        <p className="t-small text-ink-2">{fill(plural(estimate.extraDays, ...copy.bag.extraLine), { extra: groupINR(line.extra) })}</p>
                      )}
                      <p className="t-small text-ink-2">{fill(copy.piece.barDeposit, { deposit: groupINR(p.deposit) })}</p>
                    </div>
                  )}
                </div>
                <IconButton
                  tone="light"
                  label={fill(copy.bag.remove, { name: p.name })}
                  data-remove={p.code}
                  className="-mr-s2 -mt-s2"
                  onClick={() => {
                    pendingFocus.current = i;
                    bag.remove(p.code);
                  }}
                >
                  <IconClose size={20} />
                </IconButton>
              </m.li>
            );
          })}
        </AnimatePresence>
      </ul>
    </div>
  );
}

/**
 * Under the items (design 6.3, 6.10): the complete-the-look hint with its Add button, or, once a
 * look's set price applies, a line saying so. The hint says what adding the piece does to the
 * estimated rent (review finding 20) and never names a booked-out piece.
 */
export function BagLookLine({ className }: { className?: string }) {
  const bag = useBag();
  const { hint, sets } = bag.estimate;
  if (hint) {
    const piece = pieceByCode(hint.code);
    return (
      <div className={cx("bag-hint", className)}>
        {piece && <Picture photo={piece.photos[0]} sizes={SIZES.thumb} alt="" className="bag-hint-coin" />}
        <p className="t-small min-w-0 flex-1 text-ink">{hintText(hint)}</p>
        <button type="button" className="bag-pill bag-pill-light shrink-0" aria-label={fill(copy.piece.addNamed, { name: hint.name })} onClick={() => bag.add(hint.code)}>
          <IconPlus size={18} />
          <span>{copy.bag.hintAdd}</span>
        </button>
      </div>
    );
  }
  if (sets.length === 0) return null;
  return (
    <ul className={cx("space-y-s2", className)}>
      {sets.map((set) => (
        <li key={set.slug} className="bag-set-line">
          <IconCheck size={18} className="mt-px shrink-0" />
          <span>{fill(copy.bag.setApplied, { look: set.name })}</span>
        </li>
      ))}
    </ul>
  );
}
