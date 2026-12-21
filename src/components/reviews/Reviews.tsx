import { useEffect, useRef, useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import { site } from "../../config/catalog";
import { copy, fill } from "../../lib/copy";
import { cx } from "../../lib/cx";
import { ease, useCalmMotion } from "../../lib/motion";
import { LAPTOP, useMediaQuery } from "../../lib/useMediaQuery";
import { COIN_DOTS, COIN_RINGS, COIN_SIZE } from "../motifs/paths";
import { FunctionCard } from "./FunctionCard";

// Reviews (design 1.10 Home §7): one function card at a time. Hidden when there are none.
// - Laptop: the numeral, the title, the placeholder pill and two coin buttons on the left (5
//   columns); the card stack on the right (7). Every review renders in the same grid cell, hidden,
//   so the stack takes the tallest card's height and nothing below moves; the shown card sits on
//   top of two still card edges (−2° and 1.5°, 10px down). Next and previous wrap around: the card
//   goes up and out (opacity 0, y −12, 200ms), then the next comes up in (y 12 → 0, 200ms), and
//   "Review {i} of {n}" is announced politely. Calm mode swaps at once.
// - Phones: a snap row of full cards at 86vw with coin dots; tablets: two cards per view.

/** A 44px coin face with a chevron in place of the lotus: the prev and next buttons. */
function CoinArrow({ dir }: { dir: "prev" | "next" }) {
  const c = COIN_SIZE / 2;
  return (
    <svg aria-hidden="true" focusable="false" viewBox={`0 0 ${COIN_SIZE} ${COIN_SIZE}`} width="44" height="44" fill="none">
      <circle cx={c} cy={c} r={COIN_RINGS[0]} stroke="currentColor" strokeWidth={1} vectorEffect="non-scaling-stroke" />
      {COIN_DOTS.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={0.8} fill="currentColor" />
      ))}
      <path
        d={dir === "prev" ? "M27 16L19 24L27 32" : "M21 16L29 24L21 32"}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function Stack() {
  const calm = useCalmMotion();
  const reviews = site.reviews;
  const n = reviews.length;
  const [current, setCurrent] = useState(0);
  const go = (step: number) => setCurrent((i) => (i + step + n) % n);
  const swap = calm ? { duration: 0 } : { duration: 0.2, ease: ease.out };
  return (
    <div className="reviews-layout">
      <div className="reviews-side">
        <span aria-hidden="true" className="numeral-outline section-numeral">
          05
        </span>
        <h2 id="reviews-title" className="t-display mt-s4 text-ink">
          {copy.reviews.title}
        </h2>
        <p className="reviews-pill t-label mt-s6">{copy.reviews.label}</p>
        {n > 1 && (
          <div className="mt-s8 flex items-center gap-s3">
            <button type="button" className="coin-btn" aria-label={copy.reviews.prev} onClick={() => go(-1)}>
              <CoinArrow dir="prev" />
            </button>
            <button type="button" className="coin-btn" aria-label={copy.reviews.next} onClick={() => go(1)}>
              <CoinArrow dir="next" />
            </button>
            <p className="t-label ml-s3 tabular-nums text-ink-2" aria-hidden="true">
              {current + 1} / {n}
            </p>
          </div>
        )}
        <p className="sr-only" aria-live="polite">
          {fill(copy.reviews.position, { i: current + 1, n })}
        </p>
      </div>
      <div className="reviews-stack">
        {n > 1 && (
          <>
            <span aria-hidden="true" className="reviews-edge reviews-edge-a" />
            <span aria-hidden="true" className="reviews-edge reviews-edge-b" />
          </>
        )}
        {/* Every card, hidden, in the same cell: the stack is as tall as the tallest one. */}
        {reviews.map((r) => (
          <div key={`${r.name}-${r.quote}`} aria-hidden="true" className="reviews-sizer">
            <FunctionCard review={r} />
          </div>
        ))}
        <AnimatePresence mode="wait" initial={false}>
          <m.div
            key={current}
            className="reviews-front"
            initial={{ opacity: 0, y: calm ? 0 : 12 }}
            animate={{ opacity: 1, y: 0, transition: swap }}
            exit={{ opacity: 0, y: calm ? 0 : -12, transition: swap }}
          >
            <FunctionCard review={reviews[current]} className="h-full" />
          </m.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function Row() {
  const reviews = site.reviews;
  const row = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const el = row.current;
    if (!el) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      const first = el.querySelector<HTMLElement>(".snap-row-item");
      if (!first) return;
      const step = first.offsetWidth + 16;
      setCurrent(Math.max(0, Math.min(reviews.length - 1, Math.round(el.scrollLeft / step))));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [reviews.length]);

  return (
    <>
      <div className="wrap">
        <span aria-hidden="true" className="numeral-outline section-numeral">
          05
        </span>
        <h2 id="reviews-title" className="t-display mt-s4 text-ink">
          {copy.reviews.title}
        </h2>
        <p className="reviews-pill t-label mt-s5">{copy.reviews.label}</p>
      </div>
      <div ref={row} className="snap-row reviews-row mt-s8" role="region" aria-label={copy.reviews.region} tabIndex={0}>
        <div className="snap-row-track">
          {reviews.map((r) => (
            <div key={`${r.name}-${r.quote}`} className="snap-row-item reviews-item">
              <FunctionCard review={r} className="h-full" />
            </div>
          ))}
        </div>
      </div>
      {reviews.length > 1 && (
        <div aria-hidden="true" className="reviews-dots">
          {reviews.map((r, i) => (
            <span key={`${r.name}-${r.quote}`} className={cx("reviews-dot", i === current && "is-current")} />
          ))}
        </div>
      )}
    </>
  );
}

export function Reviews() {
  const laptop = useMediaQuery(LAPTOP);
  if (site.reviews.length === 0) return null;
  return (
    <section aria-labelledby="reviews-title" data-surface="light" className="reviews surface-ivory">
      {laptop ? (
        <div className="wrap">
          <Stack />
        </div>
      ) : (
        <Row />
      )}
    </section>
  );
}
