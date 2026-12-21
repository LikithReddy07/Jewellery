import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, m, useSpring, useTransform } from "framer-motion";
import { site } from "../../config/catalog";
import { copy, fill, plural } from "../../lib/copy";
import { cx } from "../../lib/cx";
import { formatDay } from "../../lib/dates";
import { groupINR } from "../../lib/money";
import { springs, useCalmMotion } from "../../lib/motion";
import { KasuCoin } from "../motifs/KasuCoin";
import { DigitRoll } from "../ui/DigitRoll";
import { GoldText } from "../ui/GoldText";

// Gold vs rent (design 1.10 Home §3, 7.2 moment 3). A native range input picks the weight of the
// look in grams; two counters roll to its price in 22K gold and to the rent for the same look.
// - Laptop: the title and sub in 5 columns; in the other 7 the counters, stacked with the gold
//   first and right-aligned in boxes sized for their widest value (review finding 25), so digits
//   roll in place and nothing around them moves.
// - The lanes: a "Rent" lane with a fixed 6px grain (at the real ratios, 1/146 to 1/467, a rent bar
//   would never visibly move) and a "Gold" lane whose bar grows to g / maxGrams, with a dimension
//   bracket from the grain's edge to the bar's end, captioned "about 1/{ratio} of the gold".
// - The slider keeps the native thumb for dragging and keys (transparent, 44px); a decorative kasu
//   coin rides on it and turns with the grams. aria-valuetext carries the result.
// The bar, the bracket, the coin and the fill follow springs.soft, and only transform animates.
// Calm mode: they jump, and the digits crossfade in 150ms (DigitRoll's calm variant).

const COIN = 36;
const THUMB = 44;
const GRAIN = 6;

/** The rent for a weight: the first tier that reaches it. */
function rentFor(g: number): { rent: number; label: string } {
  const tiers = site.meter.tiers;
  return tiers.find((t) => t.uptoGrams >= g) ?? tiers[tiers.length - 1];
}

/** A rolling amount's box width in em: 0.62em a digit, 0.3em a comma (the .digit-* slots). */
function boxEm(value: string): number {
  return Array.from(value).reduce((w, ch) => w + (ch === "," ? 0.3 : 0.62), 0);
}

function Counter({ value, widest, caption, gold }: { value: string; widest: string; caption: string; gold?: boolean }) {
  return (
    <div className="meter-counter">
      <p className="t-label text-cream-2">{caption}</p>
      <p className={cx("t-numeral meter-amount", gold ? "meter-amount-gold" : "text-ivory")}>
        <span aria-hidden="true" className="rupee">
          ₹
        </span>
        <span className="meter-box" style={{ width: `${boxEm(widest)}em` }}>
          <span className="sr-only">₹</span>
          <DigitRoll value={value} />
        </span>
      </p>
    </div>
  );
}

export function GoldMeter() {
  const { meter, booking, brand } = site;
  const calm = useCalmMotion();
  const id = useId();
  const [g, setG] = useState(meter.defaultGrams);
  const track = useRef<HTMLDivElement>(null);
  const lanes = useRef<HTMLDivElement>(null);
  const [trackW, setTrackW] = useState(0);
  const [laneW, setLaneW] = useState(0);

  const gold = g * meter.goldRate22kPerGram;
  const tier = rentFor(g);
  const ratio = Math.round(gold / tier.rent);
  const widestGold = groupINR(meter.maxGrams * meter.goldRate22kPerGram);
  const widestRent = groupINR(Math.max(...meter.tiers.map((t) => t.rent)));
  const t = (g - meter.minGrams) / (meter.maxGrams - meter.minGrams);
  const p = g / meter.maxGrams;

  // Widths for the coin's travel and the bracket's ends, kept by ResizeObservers.
  useLayoutEffect(() => {
    const els = [track.current, lanes.current];
    if (!els[0] || !els[1]) return undefined;
    const measure = () => {
      setTrackW(track.current?.offsetWidth ?? 0);
      setLaneW(lanes.current?.offsetWidth ?? 0);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(measure);
    els.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // One spring for the slider's position and one for the bar's share of the lane.
  const tSpring = useSpring(t, springs.soft);
  const pSpring = useSpring(p, springs.soft);
  useEffect(() => {
    if (calm) {
      tSpring.jump(t);
      pSpring.jump(p);
    } else {
      tSpring.set(t);
      pSpring.set(p);
    }
  }, [t, p, calm, tSpring, pSpring]);

  const coinX = useTransform(tSpring, (v) => 4 + v * Math.max(0, trackW - THUMB));
  const coinRotate = useTransform(tSpring, (v) => (meter.minGrams + v * (meter.maxGrams - meter.minGrams)) * 1.2);
  const bracket = useTransform(pSpring, (v) => (laneW > GRAIN ? Math.max(0, (v * laneW - GRAIN) / (laneW - GRAIN)) : 0));
  const tickX = useTransform(pSpring, (v) => v * laneW - 1);

  const valueText = fill(copy.meter.valueText, { g, gold: groupINR(gold), rent: groupINR(tier.rent) });

  return (
    <section aria-labelledby="meter-title" data-surface="dark" className="meter surface-noir">
      <div className="wrap meter-grid">
        <div className="meter-intro">
          <h2 id="meter-title" className="t-display">
            <GoldText>{copy.meter.title}</GoldText>
          </h2>
          <p className="t-lead mt-s5 max-w-[34ch] text-cream-2">{copy.meter.sub}</p>
        </div>

        <div className="meter-panel">
          <div className="meter-counters">
            <Counter value={groupINR(gold)} widest={widestGold} caption={fill(copy.meter.gold, { rate: groupINR(meter.goldRate22kPerGram) })} gold />
            <Counter value={groupINR(tier.rent)} widest={widestRent} caption={plural(booking.rentalDays, ...copy.meter.rent)} />
          </div>

          <div aria-hidden="true" className="meter-lanes">
            <span className="meter-lane-label t-label">{copy.meter.lanes.rent}</span>
            <span ref={lanes} className="meter-lane">
              <span className="meter-grain" />
            </span>
            <span className="meter-lane-label t-label">{copy.meter.lanes.gold}</span>
            <span className="meter-lane">
              <m.span className="meter-bar" style={{ scaleX: pSpring }} />
            </span>
            <span />
            <span className="meter-bracket">
              <span className="meter-tick" />
              <m.span className="meter-bracket-line" style={{ scaleX: bracket }} />
              <m.span className="meter-tick meter-tick-end" style={{ x: tickX }} />
              <span className="meter-bracket-caption t-small">
                {copy.meter.bracket.split("{ratio}")[0]}
                <DigitRoll value={String(ratio)} className="meter-ratio" />
                {copy.meter.bracket.split("{ratio}")[1]}
              </span>
            </span>
          </div>

          <div className="meter-slider">
            <div className="meter-slider-head">
              <label htmlFor={id} className="t-label text-cream-2">
                {copy.meter.slider}
              </label>
              <span aria-hidden="true" className="t-price text-ivory">
                {fill(copy.meter.grams, { n: g })}
              </span>
            </div>
            <div ref={track} className="meter-track">
              <span aria-hidden="true" className="meter-track-line" />
              <m.span aria-hidden="true" className="meter-track-fill" style={{ scaleX: tSpring }} />
              <input
                id={id}
                type="range"
                className="meter-input"
                min={meter.minGrams}
                max={meter.maxGrams}
                step={meter.stepGrams}
                value={g}
                aria-valuetext={valueText}
                onChange={(e) => setG(Number(e.target.value))}
              />
              <m.span aria-hidden="true" className="meter-coin" style={{ x: coinX, rotate: coinRotate }}>
                <KasuCoin size={COIN} />
              </m.span>
            </div>
            <div className="meter-tier">
              <AnimatePresence initial={false}>
                <m.p
                  key={tier.label}
                  className="t-lead text-ivory"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15, ease: "linear" }}
                >
                  {tier.label}
                </m.p>
              </AnimatePresence>
            </div>
            <p className="t-small mt-s3 text-cream-3">
              {fill(copy.meter.footnote, { rate: groupINR(meter.goldRate22kPerGram), brand: brand.name, date: formatDay(meter.goldRateDate) })}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
