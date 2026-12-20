import { useRef } from "react";
import { useParams } from "react-router";
import { collectionBySlug, occasionBySlug, pieceBySlug, site } from "../config/catalog";
import { PageTitle } from "../components/layout/PageTitle";
import { Badge } from "../components/ui/Badge";
import { Button, ButtonLink } from "../components/ui/Button";
import { ChipLink } from "../components/ui/Chip";
import { FramedPhoto } from "../components/ui/FramedPhoto";
import { IconCheck, IconPlus } from "../components/ui/icons";
import { PageLink } from "../components/ui/PageLink";
import { Price } from "../components/ui/Price";
import { BADGE_LABELS } from "../config/vocab";
import { copy, fill, plural } from "../lib/copy";
import { SIZES } from "../lib/images";
import { groupINR } from "../lib/money";
import { useBag } from "../state/bag-context";
import { useUi } from "../state/ui-context";
import NotFoundPage from "./NotFoundPage";

// One piece (design 1.10 Piece). The main photo, the details in the laptop column order of review
// finding 5 and a working Add to bag on the bag store. The gallery, loupe, zoom gallery, pairings
// and the phone booking bar arrive with the piece increment.

export default function PiecePage() {
  const { slug = "" } = useParams();
  const piece = pieceBySlug(slug);
  const bag = useBag();
  const { flyToBag } = useUi();
  const photo = useRef<HTMLDivElement>(null);
  if (!piece) return <NotFoundPage />;

  const collection = collectionBySlug(piece.collection);
  const days = site.booking.rentalDays;
  const inBag = bag.has(piece.code);
  const occasions = piece.occasions.flatMap((s) => occasionBySlug(s) ?? []);

  return (
    <section data-surface="light" className="surface-ivory">
      <div className="wrap grid gap-s9 pb-s12 pt-s8 lg:grid-cols-12 lg:gap-s6 lg:pb-s13 lg:pt-s10">
        <div ref={photo} className="mx-auto w-[88%] max-w-[480px] lg:col-span-6 lg:w-full lg:max-w-[540px]">
          <FramedPhoto photo={piece.photos[0]} sizes={SIZES.pieceMain} priority tone="light" gap="tight" />
          {piece.photos[0].credit && <p className="t-small mt-s4 text-ink-2">{piece.photos[0].credit}</p>}
        </div>

        <div className="lg:col-span-5 lg:col-start-8 lg:pt-s6">
          {collection && (
            <PageLink to={`/${collection.path}`} className="t-label inline-flex min-h-[44px] items-center text-maroon-ink">
              {collection.name}
            </PageLink>
          )}
          <PageTitle className="t-title text-ink">{piece.name}</PageTitle>
          {piece.localNames.length > 0 && <p className="t-heading mt-s2 font-display italic text-ink-2">{piece.localNames.join(" · ")}</p>}
          <div className="mt-s5 flex flex-wrap items-center gap-s2">
            <span className="t-label rounded-pill border border-ink/25 px-s3 py-s1 text-ink-2">{piece.code}</span>
            {!piece.available && <Badge tone="bookedOut">{copy.piece.bookedOutBadge}</Badge>}
            {piece.badges.map((b) => (
              <Badge key={b} tone="ivory">
                {BADGE_LABELS[b]}
              </Badge>
            ))}
          </div>

          <div className="mt-s7 rounded-card bg-sandal p-s6">
            <p className="t-title text-ink">
              <Price amount={piece.rent} display />
              <span className="t-small ml-s2 align-middle font-sans text-ink-2">{plural(days, ...copy.piece.perDays)}</span>
            </p>
            <p className="t-small mt-s3 text-ink-2">{fill(copy.piece.extraLine, { extra: groupINR(piece.extraDayRent) })}</p>
            <p className="t-small mt-s1 text-ink-2">
              {fill(copy.piece.depositLine, { deposit: groupINR(piece.deposit) })} ·{" "}
              <PageLink to="/how-it-works/#deposit" className="link-light">
                {copy.pages.depositsLink}
              </PageLink>
            </p>
          </div>

          <div className="mt-s7 flex flex-wrap gap-s3">
            {!piece.available ? (
              <p className="t-body text-ink-2">{copy.piece.bookedOut}</p>
            ) : inBag ? (
              <ButtonLink to="/bag/" surface="light" icon={<IconCheck size={20} />}>
                {copy.piece.inBag}
              </ButtonLink>
            ) : (
              <Button
                surface="light"
                icon={<IconPlus size={20} />}
                onClick={() => {
                  if (bag.add(piece.code) === "added") flyToBag(photo.current, piece.code);
                }}
              >
                {copy.piece.add}
              </Button>
            )}
          </div>

          {occasions.length > 0 && (
            <ul className="mt-s8 flex flex-wrap gap-s2" aria-label={copy.piece.suits}>
              {occasions.map((o) => (
                <li key={o.slug}>
                  <ChipLink to={`/${o.path}`}>{o.name}</ChipLink>
                </li>
              ))}
            </ul>
          )}
          <p className="t-body mt-s7 max-w-measure text-ink-2">{piece.description}</p>
        </div>
      </div>
    </section>
  );
}
