import { useRef } from "react";
import { catalog, pieceByCode, site } from "../../config/catalog";
import type { Piece } from "../../config/content.types";
import { copy, fill, plural } from "../../lib/copy";
import { cx } from "../../lib/cx";
import { estimate } from "../../lib/estimate";
import { SIZES } from "../../lib/images";
import { formatINR } from "../../lib/money";
import { unavailableCount, type SharedItems } from "../../lib/share-link";
import { waUrl } from "../../lib/whatsapp";
import { useBag } from "../../state/bag-context";
import { useUi } from "../../state/ui-context";
import { Kolam } from "../motifs/Kolam";
import { Badge } from "../ui/Badge";
import { Button, ButtonLink } from "../ui/Button";
import { buttonClass } from "../ui/button-styles";
import { ExternalLink } from "../ui/ExternalLink";
import { GoldText } from "../ui/GoldText";
import { IconButton } from "../ui/IconButton";
import { IconCheck, IconClose, IconPlus, IconWhatsApp } from "../ui/icons";
import { Notice } from "../ui/Notice";
import { PageLink } from "../ui/PageLink";
import { Picture } from "../ui/Picture";
import { Price } from "../ui/Price";

// "Picked for you" (design 6.8), first on /bag/ when the URL has ?items=. A noir card on the ivory
// page, like a gift set on the counter: the link's valid pieces as a list, the notices, the totals
// from estimate() (so a whole look gets its set price here too), "Add all to my bag" and a per-row
// Add. Booked-out pieces show their badge and are left out of Add all. A shared link never
// replaces or clears the visitor's own bag. After Add all, or Hide, the URL goes back to /bag/,
// so a reload doesn't show the panel again.
// - The notice counts malformed and unknown codes only; codes past the 20th get shared.limit alone
//   (review finding 19).
// - The footer sorts the link's known pieces into addable (available and not in the bag), already
//   in the bag, and booked out (even when the bag holds one, as its row shows). With nothing to add
//   it says all are in the bag, or, when some are booked out, that the free ones are. When every
//   piece is booked out there is nothing to total, so it shows no ₹0: it says so and offers a
//   WhatsApp chat that names the pieces (first review, NIT 4).

/**
 * "Ask us when they're free": a click-to-chat link naming each piece by name and code, catalogue
 * data only. ExternalLink opens it directly (rel="noopener noreferrer", under the page's
 * no-referrer policy), and it is never logged or stored, as design 6.6 asks.
 */
function askLink(pieces: readonly Piece[]): string {
  const list = pieces.map((p) => fill(copy.shared.askPiece, { name: p.name, code: p.code })).join(", ");
  return waUrl(site.contact.whatsapp, fill(plural(pieces.length, ...copy.shared.askMessage), { brand: site.brand.name, pieces: list }));
}

interface SharedPicksProps {
  items: SharedItems;
  /** Replaces the URL with /bag/; the panel then goes. */
  onDone(): void;
  className?: string;
}

function SharedRow({ piece }: { piece: Piece }) {
  const bag = useBag();
  const { flyToBag } = useUi();
  const thumb = useRef<HTMLSpanElement>(null);
  const inBag = bag.has(piece.code);
  return (
    <li className="shared-item">
      <span ref={thumb} className="block w-[56px] shrink-0">
        <Picture photo={piece.photos[0]} sizes={SIZES.thumb} tone="dark" alt="" className="arch block aspect-[4/5] w-full" />
      </span>
      <div className="min-w-0">
        <PageLink to={`/${piece.path}`} className="shared-item-name t-card text-ivory">
          {piece.name}
        </PageLink>
        <p className="t-label mt-s1 text-cream-2">{piece.code}</p>
        {piece.available ? (
          <p className="t-small mt-s1 text-cream-2">
            <Price amount={piece.rent} className="font-bold text-gold-ink" /> {plural(site.booking.rentalDays, ...copy.piece.perDays)}
          </p>
        ) : (
          <Badge tone="bookedOut" className="mt-s2">
            {copy.piece.bookedOutBadge}
          </Badge>
        )}
      </div>
      {piece.available &&
        (inBag ? (
          <span className="shared-in" role="img" aria-label={copy.shared.inBag}>
            <IconCheck size={20} />
          </span>
        ) : (
          <button
            type="button"
            className="shared-add"
            aria-label={fill(copy.piece.addNamed, { name: piece.name })}
            onClick={() => {
              if (bag.add(piece.code) === "added") flyToBag(thumb.current);
            }}
          >
            <IconPlus size={20} />
          </button>
        ))}
    </li>
  );
}

export function SharedPicks({ items, onDone, className }: SharedPicksProps) {
  const bag = useBag();
  const { flyToBag } = useUi();
  const addAll = useRef<HTMLButtonElement>(null);
  const pieces = items.valid.flatMap((code) => pieceByCode(code) ?? []);
  const unavailable = unavailableCount(items);
  const missing = pieces.filter((p) => p.available && !bag.has(p.code)).map((p) => p.code);
  const bookedOut = pieces.filter((p) => !p.available);
  const allOut = pieces.length > 0 && bookedOut.length === pieces.length;
  const est = estimate(items.valid, { collect: null, return: null }, catalog);

  const head = (
    <div className="shared-head">
      <div>
        <p className="t-label text-gold-ink">{copy.shared.kicker}</p>
        <h2 id="shared-title" className="t-title mt-s3">
          <GoldText>{copy.shared.title}</GoldText>
        </h2>
      </div>
      <IconButton tone="dark" label={copy.shared.dismiss} className="-mr-s2 -mt-s1" onClick={onDone}>
        <IconClose size={24} />
      </IconButton>
    </div>
  );

  return (
    <section aria-labelledby="shared-title" data-surface="dark" className={cx("shared-panel surface-noir", className)}>
      <Kolam size={220} className="shared-kolam" />
      {head}
      {items.tooLong ? (
        <Notice tone="dark" live className="mt-s6">
          {copy.shared.tooLong}
        </Notice>
      ) : pieces.length === 0 ? (
        <div className="mt-s6">
          <Notice tone="dark" live>
            {copy.shared.none}
          </Notice>
          <div className="mt-s6 flex flex-wrap gap-s3">
            <ButtonLink to="/occasions/">{copy.actions.shopByOccasion}</ButtonLink>
            <ButtonLink to="/collections/" variant="secondary">
              {copy.actions.seeCollections}
            </ButtonLink>
          </div>
        </div>
      ) : (
        <>
          {(unavailable > 0 || items.overLimit > 0) && (
            <div className="mt-s6 space-y-s3">
              {unavailable > 0 && (
                <Notice tone="dark" live>
                  {plural(unavailable, ...copy.shared.notice)}
                </Notice>
              )}
              {items.overLimit > 0 && <Notice tone="dark">{copy.shared.limit}</Notice>}
            </div>
          )}
          <ul className="shared-list">
            {pieces.map((p) => (
              <SharedRow key={p.code} piece={p} />
            ))}
          </ul>
          <div className="shared-foot">
            {allOut ? (
              <>
                <p className="t-small text-cream-2">{plural(bookedOut.length, ...copy.shared.allOut)}</p>
                <ExternalLink href={askLink(bookedOut)} className={buttonClass()}>
                  <span className="btn-label">
                    <IconWhatsApp size={20} />
                    {plural(bookedOut.length, ...copy.shared.ask)}
                  </span>
                </ExternalLink>
              </>
            ) : (
              <>
                <p className="t-small text-cream-2">
                  {plural(site.booking.rentalDays, ...copy.bag.estimate.rent)} <span className="font-bold text-ivory">{formatINR(est.rentTotal)}</span> ·{" "}
                  {copy.bag.estimate.deposit} <span className="font-bold text-ivory">{formatINR(est.deposit)}</span>
                </p>
                {missing.length > 0 ? (
                  <Button
                    ref={addAll}
                    icon={<IconPlus size={20} />}
                    onClick={() => {
                      const added = bag.addMany(missing);
                      if (added > 0) flyToBag(addAll.current, { count: added, toast: plural(added, ...copy.toasts.addedMany) });
                      onDone();
                    }}
                  >
                    {copy.shared.addAll}
                  </Button>
                ) : (
                  <p className="t-small inline-flex items-center gap-s2 text-cream-2">
                    <IconCheck size={18} className="text-gold-3" />
                    {bookedOut.length > 0 ? copy.shared.freeIn : copy.shared.allIn}
                  </p>
                )}
              </>
            )}
          </div>
        </>
      )}
    </section>
  );
}
