import { useCallback, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { AnimatePresence, m, type Variants } from "framer-motion";
import { catalog, homePicks, lookBySlug, openingOccasion, pieceByCode, site } from "../../config/catalog";
import type { Look, Occasion } from "../../config/content.types";
import { copy, fill, plural } from "../../lib/copy";
import { cx } from "../../lib/cx";
import { SIZES } from "../../lib/images";
import { lookOffer, offerHeadline } from "../../lib/looks";
import { groupINR } from "../../lib/money";
import { ease, useCalmMotion } from "../../lib/motion";
import { THEME_CLASS } from "../../lib/themes";
import { LAPTOP, TABLET_UP, useMediaQuery } from "../../lib/useMediaQuery";
import { occasionEnquiryText, waUrl } from "../../lib/whatsapp";
import { useBag } from "../../state/bag-context";
import { PieceCard } from "../catalogue/PieceCard";
import { PieceCoins } from "../catalogue/PieceCoins";
import { Arch } from "../motifs/Arch";
import { ArchRow } from "../motifs/ArchRow";
import { Kolam } from "../motifs/Kolam";
import { ExternalLink } from "../ui/ExternalLink";
import { IconArrowRight, IconChevronLeft, IconChevronRight, IconWhatsApp } from "../ui/icons";
import { IconButton } from "../ui/IconButton";
import { PageLink } from "../ui/PageLink";
import { Picture } from "../ui/Picture";
import { OccasionCard } from "./OccasionCard";
import { ThemeLayers } from "./ThemeLayers";

// "What's the function?" (design 1.10 Home §2, 7.2 moment 2). A radiogroup of occasion cards in a
// snap carousel re-themes the section and swaps the picks below it.
// - The cards follow the ARIA radio pattern: one tab stop, arrows and Home/End move focus and the
//   choice together and bring the card into view. Laptops add prev/next buttons that page the row.
// - Choosing an occasion fills the bag's occasion while it is empty (design 6.9).
// - The picks (review finding 9) always fill 8 slots on laptops, 6 on tablets and 4 on phones, so
//   the section keeps its height from one occasion to the next: the occasion's pieces first
//   (available ones first), then its looks as tiles, then one "Ask us for {occasion}" WhatsApp
//   tile, then quiet kolam cells. Looks that don't fit as tiles become pills under the grid (up to
//   two, on a noir-2 ground with the saving as an emerald pill, review finding 7), and "See all"
//   shows when the occasion has more pieces than the picks. The room under the grid is reserved for
//   the most pills and links any occasion needs, so that doesn't move the page either.
// - The picks fade out in 120ms and the new ones rise in, 40ms apart; a polite live region says
//   how many picks there are. Calm mode only crossfades.

const PILLS_MAX = 2;

interface Plan {
  picks: ReturnType<typeof homePicks>;
  tileLooks: Look[];
  pillLooks: Look[];
  ask: boolean;
  quiet: number;
  seeAll: boolean;
}

function planFor(o: Occasion, slots: number): Plan {
  const picks = homePicks(o, slots);
  const looks = o.lookSlugs.flatMap((s) => lookBySlug(s) ?? []);
  const spare = slots - picks.length;
  const tileLooks = looks.slice(0, Math.max(0, spare));
  const rest = spare - tileLooks.length;
  return {
    picks,
    tileLooks,
    pillLooks: looks.slice(tileLooks.length, tileLooks.length + PILLS_MAX),
    ask: rest > 0,
    quiet: Math.max(0, rest - 1),
    seeAll: o.pieceCodes.length > picks.length,
  };
}

const block: Variants = {
  enter: { opacity: 1 },
  shown: { opacity: 1, transition: { staggerChildren: 0.04 } },
  exit: { opacity: 0, transition: { duration: 0.12, ease: "linear" } },
};

const rise: Variants = {
  enter: { opacity: 0, y: 16 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.32, ease: ease.out } },
};

const calmBlock: Variants = {
  enter: { opacity: 0 },
  shown: { opacity: 1, transition: { duration: 0.12, ease: "linear" } },
  exit: { opacity: 0, transition: { duration: 0.12, ease: "linear" } },
};

/** A look as a picks tile: its cover, the saving as a badge, the name and the offer. */
function LookTile({ look }: { look: Look }) {
  const offer = lookOffer(look, catalog);
  const priced = offer.kind === "set" || offer.kind === "plain";
  return (
    <div className="pick-tile pick-panel" data-surface="dark" data-cursor="view">
      <div className="relative">
        {/* The cover repeats the look the name below links to, so it is hidden from screen readers. */}
        <div aria-hidden="true">
          <Picture photo={look.cover} sizes={SIZES.grid} tone="dark" alt="" className="arch block aspect-[4/5] w-full" />
        </div>
        {offer.kind === "set" && offer.saving > 0 && (
          <span className="saving-pill pick-tile-badge">{fill(copy.look.saving, { saving: groupINR(offer.saving) })}</span>
        )}
      </div>
      <PageLink to={`/${look.path}`} className="pick-tile-link" data-compact={priced ? undefined : ""}>
        <span className="t-label block text-[color:var(--accent)]">{copy.looks.tileLabel}</span>
        <span className="t-card piece-card-name mt-s2 text-ivory">{look.name}</span>
        {priced && <span className="t-small piece-card-local mt-s1 text-cream-2">{plural(look.pieces.length, ...copy.pieces.count)}</span>}
      </PageLink>
      {/* The same lines as a card's: a priced offer takes the price line; "2 of 3 pieces free right
          now" takes the local-name and price lines together, so the tile is never taller. */}
      <p className={priced ? "t-price pick-tile-price mt-s3 text-gold-ink" : "t-small pick-tile-offer mt-s1 text-cream-2"}>{offerHeadline(look, offer)}</p>
    </div>
  );
}

/** "Ask us for {occasion}": a chat that starts with the occasion's own phrase. */
function AskTile({ occasion }: { occasion: Occasion }) {
  const href = waUrl(site.contact.whatsapp, occasionEnquiryText(site.brand.name, occasion.bookingPhrase));
  return (
    <ExternalLink href={href} className="pick-tile pick-panel ask-tile" data-surface="dark">
      <span aria-hidden="true" className="ask-tile-art">
        <Kolam size={150} tone="accent" className="ask-tile-kolam" />
        <Arch tone="accent" ratio={1.25} className="ask-tile-arch" />
        <span className="ask-tile-icon">
          <IconWhatsApp size={22} />
        </span>
      </span>
      <span className="t-label block text-[color:var(--accent)]">{copy.occasions.askLabel}</span>
      <span className="t-card piece-card-name mt-s2 text-ivory">{fill(copy.occasions.askTitle, { occasion: occasion.name })}</span>
      <span className="t-small ask-tile-body mt-s1 text-cream-2">{copy.occasions.askBody}</span>
    </ExternalLink>
  );
}

/** A wide pill for a look that didn't fit as a tile: its coins, name and offer on a noir-2 ground. */
function LookPill({ look }: { look: Look }) {
  const offer = lookOffer(look, catalog);
  const pieces = look.pieces.flatMap((code) => pieceByCode(code) ?? []);
  return (
    <PageLink to={`/${look.path}`} className="look-pill group" data-surface="dark" data-cursor="view">
      <PieceCoins pieces={pieces} tone="dark" max={3} className="look-pill-coins" />
      <span className="look-pill-text">
        <span className="look-pill-name">{look.name}</span>
        <span className="look-pill-offer">
          <span className={offer.kind === "set" || offer.kind === "plain" ? "text-ivory" : "text-cream-2"}>{offerHeadline(look, offer)}</span>
          {offer.kind === "set" && offer.saving > 0 && <span className="saving-pill">{fill(copy.look.saving, { saving: groupINR(offer.saving) })}</span>}
        </span>
      </span>
      <IconArrowRight size={18} className="look-pill-arrow" />
    </PageLink>
  );
}

export function OccasionPicker() {
  const bag = useBag();
  const calm = useCalmMotion();
  const laptop = useMediaQuery(LAPTOP);
  const tablet = useMediaQuery(TABLET_UP);
  const slots = laptop ? 8 : tablet ? 6 : 4;
  const occasions = catalog.occasions;
  const [slug, setSlug] = useState(() => openingOccasion(bag.state.occasion)?.slug ?? "");
  const index = Math.max(0, occasions.findIndex((o) => o.slug === slug));
  const occasion = occasions[index];
  const rail = useRef<HTMLDivElement>(null);
  const cards = useRef<Array<HTMLButtonElement | null>>([]);

  const plan = planFor(occasion, slots);
  // The room under the grid: the most pills and the "See all" link any occasion needs at this size.
  const reserve = useMemo(() => {
    const plans = occasions.map((o) => planFor(o, slots));
    return { pills: Math.max(0, ...plans.map((p) => p.pillLooks.length)), seeAll: plans.some((p) => p.seeAll) ? 1 : 0 };
  }, [occasions, slots]);

  /** Scrolls the card row (never the page) so card `i` is inside it, clear of the side margins. */
  const reveal = useCallback(
    (i: number, behavior: ScrollBehavior) => {
      const row = rail.current;
      const card = cards.current[i];
      if (!row || !card) return;
      const pad = parseFloat(getComputedStyle(row).scrollPaddingInlineStart) || 0;
      const left = card.offsetLeft - pad;
      const right = card.offsetLeft + card.offsetWidth + pad - row.clientWidth;
      if (row.scrollLeft > left) row.scrollTo({ left, behavior });
      else if (row.scrollLeft < right) row.scrollTo({ left: right, behavior });
    },
    [],
  );

  // The opening occasion (the bag's, say) may sit far along the row.
  const opened = useRef(false);
  useLayoutEffect(() => {
    if (opened.current) return;
    opened.current = true;
    reveal(index, "auto");
  }, [index, reveal]);

  const choose = (i: number) => {
    const o = occasions[i];
    setSlug(o.slug);
    if (bag.state.occasion === null) bag.setOccasion(o.slug);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const n = occasions.length;
    const next =
      e.key === "ArrowRight" || e.key === "ArrowDown"
        ? (i + 1) % n
        : e.key === "ArrowLeft" || e.key === "ArrowUp"
          ? (i - 1 + n) % n
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? n - 1
              : null;
    if (next === null) return;
    e.preventDefault();
    choose(next);
    cards.current[next]?.focus({ preventScroll: true });
    reveal(next, calm ? "auto" : "smooth");
  };

  const page = (dir: 1 | -1) => {
    const row = rail.current;
    if (row) row.scrollBy({ left: dir * row.clientWidth * 0.8, behavior: calm ? "auto" : "smooth" });
  };

  const footStyle = { "--pills": reserve.pills, "--pill-row": reserve.pills > 0 ? 1 : 0, "--see-all": reserve.seeAll } as CSSProperties;

  return (
    // The theme class gives the section its accent (small labels, the Ask tile); the ground crossfades in ThemeLayers.
    <section id="function" aria-labelledby="function-title" data-surface="dark" className={cx("picker surface-kumkum", THEME_CLASS[occasion.theme])}>
      <ThemeLayers theme={occasion.theme} />
      <span aria-hidden="true" className="grain grain-light theme-grain" />
      <div className="picker-body">
        <div className="wrap">
          <div className="section-head">
            <span aria-hidden="true" className="numeral-outline section-numeral">
              01
            </span>
            <div className="min-w-0 flex-1">
              <h2 id="function-title" className="t-display text-ivory">
                {copy.occasions.title}
              </h2>
              <p className="t-lead mt-s4 max-w-[40ch] text-cream-2">{copy.occasions.sub}</p>
            </div>
            <div className="picker-nav">
              <IconButton label={copy.occasions.prev} tone="dark" className="icon-btn-ringed" onClick={() => page(-1)}>
                <IconChevronLeft size={22} />
              </IconButton>
              <IconButton label={copy.occasions.next} tone="dark" className="icon-btn-ringed" onClick={() => page(1)}>
                <IconChevronRight size={22} />
              </IconButton>
            </div>
          </div>
        </div>

        <div ref={rail} className="picker-rail snap-row">
          <div role="radiogroup" aria-labelledby="function-title" className="snap-row-track picker-track">
            {occasions.map((o, i) => (
              <div key={o.slug} className="snap-row-item">
                <OccasionCard
                  ref={(el) => {
                    cards.current[i] = el;
                  }}
                  occasion={o}
                  checked={i === index}
                  onSelect={() => choose(i)}
                  onKeyDown={(e) => onKeyDown(e, i)}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="wrap picks">
          <p className="sr-only" aria-live="polite">
            {fill(plural(plan.picks.length, ...copy.occasions.picksLive), { occasion: occasion.name })}
          </p>
          <AnimatePresence mode="wait" initial={false}>
            <m.div key={occasion.slug} variants={calm ? calmBlock : block} initial="enter" animate="shown" exit="exit">
              <m.h3 variants={calm ? undefined : rise} className="picks-title">
                <span className="t-label block text-[color:var(--accent)]">{copy.occasions.picksFor}</span>
                <span className="t-heading picks-name mt-s2 block text-ivory">{occasion.name}</span>
              </m.h3>
              <ul className="picks-grid">
                {plan.picks.map((p) => (
                  <m.li key={p.code} variants={calm ? undefined : rise}>
                    <PieceCard piece={p} tone="dark" variant="pick" occasion={occasion.slug} className="h-full" />
                  </m.li>
                ))}
                {plan.tileLooks.map((look) => (
                  <m.li key={look.slug} variants={calm ? undefined : rise}>
                    <LookTile look={look} />
                  </m.li>
                ))}
                {plan.ask && (
                  <m.li key="ask" variants={calm ? undefined : rise}>
                    <AskTile occasion={occasion} />
                  </m.li>
                )}
                {Array.from({ length: plan.quiet }, (_, i) => (
                  <m.li key={`quiet-${i}`} aria-hidden="true" variants={calm ? undefined : rise}>
                    <span className="pick-tile pick-quiet">
                      <span className="pick-quiet-art arch">
                        <Kolam size={200} tone="accent" className="pick-quiet-kolam" />
                      </span>
                    </span>
                  </m.li>
                ))}
              </ul>
              <m.div variants={calm ? undefined : rise} className="picks-foot" style={footStyle}>
                {plan.pillLooks.length > 0 && (
                  <ul className="look-pills">
                    {plan.pillLooks.map((look) => (
                      <li key={look.slug} className="min-w-0">
                        <LookPill look={look} />
                      </li>
                    ))}
                  </ul>
                )}
                {plan.seeAll && (
                  <PageLink to={`/${occasion.path}`} className="picks-all group">
                    {fill(plural(occasion.pieceCodes.length, ...copy.occasions.seeAll), { occasion: occasion.name })}
                    <IconArrowRight size={18} className="transition-transform duration-200 ease-out group-hover:translate-x-1" />
                  </PageLink>
                )}
              </m.div>
            </m.div>
          </AnimatePresence>
        </div>
      </div>
      <ArchRow surface="noir" className="absolute inset-x-0 bottom-0 z-[2]" />
    </section>
  );
}
