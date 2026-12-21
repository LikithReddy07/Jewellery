import { useMemo, useRef } from "react";
import { useParams } from "react-router";
import { catalog, lookBySlug, occasionBySlug, pieceByCode } from "../config/catalog";
import type { Look, LookOffer } from "../config/content.types";
import { gridColumns } from "../components/catalogue/grid-layout";
import { PieceGrid } from "../components/catalogue/PieceGrid";
import { BottomBarSlot } from "../components/layout/BottomBarSlot";
import { Breadcrumb } from "../components/layout/Breadcrumb";
import { PageTitle } from "../components/layout/PageTitle";
import { ArchRow } from "../components/motifs/ArchRow";
import { Button } from "../components/ui/Button";
import { ChipLink } from "../components/ui/Chip";
import { FramedPhoto } from "../components/ui/FramedPhoto";
import { GoldText } from "../components/ui/GoldText";
import { IconCheck, IconPlus } from "../components/ui/icons";
import { Price } from "../components/ui/Price";
import { copy, fill, plural } from "../lib/copy";
import { SIZES } from "../lib/images";
import { lookOffer } from "../lib/looks";
import { groupINR } from "../lib/money";
import { useBag } from "../state/bag-context";
import { useUi } from "../state/ui-context";
import NotFoundPage from "./NotFoundPage";

// One look (design 1.10 Look page, 6.10). A noir band with the cover in a gold-framed arch on the
// left (5 columns) and, on the right, the name, the occasion as a dark chip (review finding 32),
// the story, the price block and the add button, all from lookOffer():
// - set: "₹{setRent} for the set", the one-by-one total struck through in cream-3, the saving as an
//   emerald pill with ivory text (review finding 7), and "Add the whole look";
// - plain: "₹{total} for {n} pieces" and "Add the whole look";
// - partial: "{free} of {count} pieces free right now" in cream-2, and "Add the {n} free pieces";
// - out: "Booked out right now…" and a disabled "Booked out" button.
// Then the pieces as cards on ivory. On phones and tablets the bands stack and the add button sits
// in the page action bar, on the tab bar. Adding fills the bag's occasion while it is empty (6.9).

/** "₹{setRent} for the set" → " for the set": the amount and its ₹ render through <Price display>. */
const SET_SUFFIX = copy.look.setPrice.split("{setRent}")[1] ?? "";

function PriceBlock({ look, offer }: { look: Look; offer: LookOffer }) {
  if (offer.kind === "set") {
    return (
      <div>
        <p className="text-ivory">
          <Price amount={offer.setRent} display className="t-title" />
          <span className="t-lead text-cream-2">{SET_SUFFIX}</span>
        </p>
        <div className="mt-s3 flex flex-wrap items-center gap-x-s4 gap-y-s2">
          <p className="t-small text-cream-3 line-through decoration-cream-3/70">{fill(copy.look.oneByOne, { total: groupINR(offer.total) })}</p>
          {offer.saving > 0 && <p className="saving-pill">{fill(copy.look.saving, { saving: groupINR(offer.saving) })}</p>}
        </div>
      </div>
    );
  }
  if (offer.kind === "plain") {
    return <p className="t-heading text-ivory">{fill(plural(look.pieces.length, ...copy.look.noSet), { total: groupINR(offer.total) })}</p>;
  }
  if (offer.kind === "partial") {
    return <p className="t-lead text-cream-2">{fill(copy.look.partial, { free: offer.free.length, count: look.pieces.length })}</p>;
  }
  return <p className="t-lead text-cream-2">{copy.look.allOut}</p>;
}

/**
 * The look's add button (design 6.10): every piece, or only the free ones, in look order, within
 * the 20-piece limit and with the occasion pre-fill. Up to 6 coins fly from it into the bag, with
 * one announcement (7.2 moment 6). Once they are all in the bag it opens the drawer.
 */
function AddLookButton({ look, offer, block = false }: { look: Look; offer: LookOffer; block?: boolean }) {
  const bag = useBag();
  const { flyToBag, openBag } = useUi();
  const button = useRef<HTMLButtonElement>(null);
  if (offer.kind === "out") {
    return (
      <Button block={block} disabled>
        {copy.piece.bookedOutBadge}
      </Button>
    );
  }
  const free = offer.free;
  if (free.every((code) => bag.has(code))) {
    return (
      <Button block={block} icon={<IconCheck size={20} />} onClick={() => openBag()}>
        {copy.piece.inBag}
      </Button>
    );
  }
  const label = offer.kind === "partial" ? plural(free.length, ...copy.look.addFree) : copy.look.addAll;
  return (
    <Button
      ref={button}
      block={block}
      icon={<IconPlus size={20} />}
      onClick={() => {
        const added = bag.addMany(free, { occasion: look.occasion });
        if (added > 0) flyToBag(button.current, { count: added, toast: plural(added, ...copy.toasts.addedMany) });
      }}
    >
      {label}
    </Button>
  );
}

export default function LookPage() {
  const { slug = "" } = useParams();
  const look = lookBySlug(slug);
  const pieces = useMemo(() => (look ? look.pieces.flatMap((code) => pieceByCode(code) ?? []) : []), [look]);
  if (!look) return <NotFoundPage />;
  const occasion = occasionBySlug(look.occasion);
  const offer = lookOffer(look, catalog);

  return (
    <>
      <section data-surface="dark" className="surface-noir relative overflow-hidden">
        <div className="wrap grid gap-s8 pb-s12 pt-s9 lg:grid-cols-12 lg:items-center lg:gap-s6 lg:pb-s11 lg:pt-s10">
          <FramedPhoto photo={look.cover} sizes={SIZES.headerCover} priority className="look-cover mx-auto lg:col-span-5 lg:mx-0" />
          <div className="lg:col-span-6 lg:col-start-7">
            <Breadcrumb
              crumbs={[{ label: copy.nav.home, to: "/" }, { label: copy.nav.looks, to: "/looks/" }, { label: look.name }]}
              className="mb-s6 hidden lg:block"
            />
            <PageTitle className="t-display max-w-[13em]">
              <GoldText>{look.name}</GoldText>
            </PageTitle>
            {occasion && (
              <ChipLink tone="dark" to={`/${occasion.path}`} className="mt-s6">
                {occasion.name}
              </ChipLink>
            )}
            <p className="t-lead mt-s6 max-w-[44ch] text-cream-2">{look.story}</p>
            <div className="mt-s8 border-t border-hairline pt-s7">
              <PriceBlock look={look} offer={offer} />
              <div className="mt-s7 hidden lg:block">
                <AddLookButton look={look} offer={offer} />
              </div>
            </div>
          </div>
        </div>
        <ArchRow surface="ivory" className="absolute inset-x-0 bottom-0" />
      </section>

      <section data-surface="light" aria-labelledby="look-pieces" className="surface-ivory">
        <div className="wrap pb-s12 pt-s11 lg:pb-s13 lg:pt-s12">
          <div className="flex flex-wrap items-baseline justify-between gap-s4">
            <h2 id="look-pieces" className="t-title text-ink">
              {copy.look.inThisLook}
            </h2>
            <p className="t-small text-ink-2">{plural(pieces.length, ...copy.pieces.count)}</p>
          </div>
          <PieceGrid pieces={pieces} columns={gridColumns(pieces.length)} occasion={look.occasion} className="mt-s8" />
        </div>
      </section>

      <BottomBarSlot>
        <div className="action-bar">
          <AddLookButton look={look} offer={offer} block />
        </div>
      </BottomBarSlot>
    </>
  );
}
