import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { m, useScroll, useTransform, type MotionValue } from "framer-motion";
import { catalog, runwayCollections } from "../../config/catalog";
import type { Collection } from "../../config/content.types";
import { copy, fill, plural } from "../../lib/copy";
import { useCalmMotion } from "../../lib/motion";
import { LAPTOP, useMediaQuery } from "../../lib/useMediaQuery";
import { ArchRow } from "../motifs/ArchRow";
import { GoldText } from "../ui/GoldText";
import { IconButton } from "../ui/IconButton";
import { IconChevronLeft, IconChevronRight } from "../ui/icons";
import { RunwayAllCard, RunwayCard } from "./RunwayCard";

// The collection runway (design 1.10 Home §4, 7.2 moment 4): the featured collections in order (or
// all of them, at most 8), then an "All {n} collections" card.
// - Laptop, full motion: the page scrolls and the row moves sideways. The section is as tall as
//   the sideways travel plus the frame, and a frame pinned under the sticky header (top:
//   var(--header-h), height 100vh − header, review finding 2) shows the row, moved by the scroll
//   progress; a hairline in the title row shows how far along it is. The frame is overflow: clip,
//   not hidden: a hidden box is still a scroll container, and focusing a card in it would scroll
//   the frame itself. A card that takes focus scrolls the page to the point that centres it.
// - Phones, tablets and calm mode: a native snap row (80vw or 44vw cards) with "{i} / {n}", and
//   prev/next buttons from tablets up.

const GAP = 24;
const COVER_RESERVE = 300; // the title row, the gaps and the text under the cover (review finding 2)
const COVER_MAX = 560;

function px(name: string): number {
  return parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0;
}

interface Measure {
  travel: number;
  frame: number;
  header: number;
  /** Each card's left edge in the track and its width. */
  cards: Array<{ left: number; width: number }>;
  margin: number;
  viewport: number;
}

/** A first guess from the CSS formulas, so the section has about the right height before measuring. */
function estimate(n: number): Measure {
  const header = px("--header-h") || 76;
  const vh = window.innerHeight;
  const viewport = document.documentElement.clientWidth;
  const margin = px("--margin") || 40;
  const width = Math.min(vh - header - COVER_RESERVE, COVER_MAX) * 0.8;
  const cards = Array.from({ length: n }, (_, i) => ({ left: i * (width + GAP), width }));
  const track = n * width + (n - 1) * GAP;
  return { travel: Math.max(0, track - (viewport - 2 * margin)), frame: vh - header, header, cards, margin, viewport };
}

function usePinnedMeasure(stage: RefObject<HTMLDivElement | null>, track: RefObject<HTMLDivElement | null>, n: number): Measure {
  const [m, setM] = useState(() => estimate(n));
  useLayoutEffect(() => {
    const el = track.current;
    const box = stage.current;
    if (!el || !box) return undefined;
    const measure = () => {
      const header = px("--header-h");
      // The stage's side padding lines the first card up with the content column (as .wrap does).
      const margin = parseFloat(getComputedStyle(box).paddingLeft) || 0;
      const viewport = document.documentElement.clientWidth;
      const items = Array.from(el.children) as HTMLElement[];
      const cards = items.map((c) => ({ left: c.offsetLeft, width: c.offsetWidth }));
      const last = cards[cards.length - 1];
      const width = last ? last.left + last.width : 0;
      setM({ travel: Math.max(0, width - (viewport - 2 * margin)), frame: window.innerHeight - header, header, cards, margin, viewport });
    };
    measure();
    window.addEventListener("resize", measure);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(el);
    return () => {
      window.removeEventListener("resize", measure);
      observer?.disconnect();
    };
  }, [stage, track, n]);
  return m;
}

/**
 * The title row. On laptops it is one compact line, so the pinned frame keeps its 96px for it
 * (review finding 2), and the calm row keeps the whole runway within one screen.
 */
function Head({ total, compact, progress, children }: { total: number; compact: boolean; progress?: MotionValue<number>; children?: ReactNode }) {
  return (
    <div className="section-head runway-head">
      <span aria-hidden="true" className={compact ? "numeral-outline section-numeral runway-numeral" : "numeral-outline section-numeral"}>
        02
      </span>
      <h2 id="runway-title" className={compact ? "t-title min-w-0 flex-1" : "t-display min-w-0 flex-1"}>
        <GoldText>{plural(total, ...copy.runway.title)}</GoldText>
      </h2>
      {progress && (
        <span aria-hidden="true" className="runway-progress">
          <m.span className="runway-progress-fill" style={{ scaleX: progress }} />
        </span>
      )}
      {children}
    </div>
  );
}

function Pinned({ collections, total }: { collections: Collection[]; total: number }) {
  const section = useRef<HTMLElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const calm = useCalmMotion();
  const size = usePinnedMeasure(stage, track, collections.length + 1);
  const { scrollYProgress } = useScroll({ target: section, offset: [`start ${size.header}px`, "end end"] });
  const x = useTransform(scrollYProgress, [0, 1], [0, -size.travel]);

  // Older engines without overflow: clip: the frame must never scroll itself.
  useEffect(() => {
    const el = frame.current;
    if (!el) return undefined;
    const reset = () => {
      if (el.scrollLeft !== 0) el.scrollLeft = 0;
      if (el.scrollTop !== 0) el.scrollTop = 0;
    };
    el.addEventListener("scroll", reset, { passive: true });
    return () => el.removeEventListener("scroll", reset);
  }, []);

  /** The runway progress at which card i is centred on the screen. */
  const centreOf = useCallback(
    (i: number) => {
      const c = size.cards[i];
      if (!c || size.travel <= 0) return 0;
      return Math.max(0, Math.min(1, (size.margin + c.left + c.width / 2 - size.viewport / 2) / size.travel));
    },
    [size],
  );

  const onCardFocus = (i: number) => {
    const el = section.current;
    if (!el) return;
    // The browser's own scroll-into-view can only move the page vertically, as the frame is clipped.
    const top = el.getBoundingClientRect().top + window.scrollY - size.header;
    window.scrollTo({ top: top + centreOf(i) * size.travel, behavior: calm ? "auto" : "smooth" });
  };

  const range = (i: number): [number, number] => {
    const c = size.cards[i];
    if (!c || size.travel <= 0) return [0, 1];
    return [(size.margin + c.left - size.viewport) / size.travel, (size.margin + c.left + c.width) / size.travel];
  };

  return (
    <section
      ref={section}
      aria-labelledby="runway-title"
      data-surface="dark"
      className="runway runway-pinned surface-noir"
      style={{ height: size.travel + size.frame }}
    >
      <div ref={frame} className="runway-frame">
        <div className="wrap">
          <Head total={total} compact progress={scrollYProgress} />
        </div>
        <div ref={stage} className="runway-stage">
          <m.div ref={track} className="runway-track" style={{ x }}>
            {collections.map((c, i) => (
              <RunwayCard key={c.slug} collection={c} parallax={{ progress: scrollYProgress, range: range(i) }} onFocus={() => onCardFocus(i)} />
            ))}
            <RunwayAllCard total={total} onFocus={() => onCardFocus(collections.length)} />
          </m.div>
        </div>
      </div>
      <ArchRow surface="ivory" className="absolute inset-x-0 bottom-0" />
    </section>
  );
}

function Row({ collections, total, laptop }: { collections: Collection[]; total: number; laptop: boolean }) {
  const calm = useCalmMotion();
  const row = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const n = collections.length + 1;

  // "{i} / {n}": the card most in view.
  useEffect(() => {
    const el = row.current;
    if (!el || typeof IntersectionObserver === "undefined") return undefined;
    const items = Array.from(el.querySelectorAll<HTMLElement>(".snap-row-item"));
    const seen = new Map<Element, number>();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => seen.set(e.target, e.intersectionRatio));
        let best = 0;
        let ratio = -1;
        items.forEach((item, i) => {
          const r = seen.get(item) ?? 0;
          if (r > ratio + 0.01) {
            ratio = r;
            best = i;
          }
        });
        setCurrent(best);
      },
      { root: el, threshold: [0, 0.25, 0.5, 0.75, 1] },
    );
    items.forEach((item) => io.observe(item));
    return () => io.disconnect();
  }, [n]);

  const page = (dir: 1 | -1) => {
    const el = row.current;
    const item = el?.querySelector<HTMLElement>(".snap-row-item");
    if (!el || !item) return;
    el.scrollBy({ left: dir * (item.offsetWidth + GAP), behavior: calm ? "auto" : "smooth" });
  };

  const counter = (
    <p className="t-label tabular-nums text-cream-2" aria-hidden="true">
      {fill(copy.runway.position, { i: current + 1, n })}
    </p>
  );
  const nav = (
    <div className="runway-nav">
      <IconButton label={copy.runway.prev} tone="dark" className="icon-btn-ringed" onClick={() => page(-1)}>
        <IconChevronLeft size={22} />
      </IconButton>
      <IconButton label={copy.runway.next} tone="dark" className="icon-btn-ringed" onClick={() => page(1)}>
        <IconChevronRight size={22} />
      </IconButton>
    </div>
  );

  return (
    <section aria-labelledby="runway-title" data-surface="dark" className="runway runway-row surface-noir">
      <div className="wrap">
        {/* Calm laptops: the counter and the buttons join the title row, so the runway fits one screen. */}
        <Head total={total} compact={laptop}>
          {laptop && (
            <div className="flex items-center gap-s5">
              {counter}
              {nav}
            </div>
          )}
        </Head>
      </div>
      <div ref={row} className="snap-row runway-snap" role="region" aria-label={copy.runway.region} tabIndex={0}>
        <div className="snap-row-track">
          {collections.map((c) => (
            <div key={c.slug} className="snap-row-item runway-item">
              <RunwayCard collection={c} />
            </div>
          ))}
          <div className="snap-row-item runway-item">
            <RunwayAllCard total={total} />
          </div>
        </div>
      </div>
      {!laptop && (
        <div className="wrap runway-foot">
          {counter}
          {nav}
        </div>
      )}
      <ArchRow surface="ivory" className="absolute inset-x-0 bottom-0" />
    </section>
  );
}

export function CollectionRunway() {
  const laptop = useMediaQuery(LAPTOP);
  const calm = useCalmMotion();
  const collections = runwayCollections();
  const total = catalog.collections.length;
  return laptop && !calm ? <Pinned collections={collections} total={total} /> : <Row collections={collections} total={total} laptop={laptop} />;
}
