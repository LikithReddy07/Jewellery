import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { m, useMotionValueEvent, useScroll } from "framer-motion";
import { site } from "../../config/catalog";
import { copy, fill } from "../../lib/copy";
import { ease, useCalmMotion } from "../../lib/motion";
import { useInViewOnce } from "../../lib/useInViewOnce";
import { LAPTOP, useMediaQuery } from "../../lib/useMediaQuery";
import { KasuCoin } from "../motifs/KasuCoin";

// How renting works as five kasu coins on a gold line (design 1.10 Home §6 and How it works,
// 7.2 "Timeline extras"). The line runs from the first coin's centre to the last one's (measured,
// since the steps' text sets the spacing).
// - Compact (home): across on laptops and down the left on phones and tablets. When it first comes
//   into view the line draws itself from its start (scaleX on laptops, scaleY below, 1.2s,
//   ease.inOut) and each coin pops in (scale 0.6 → 1) 0.24s after the one before.
// - Full (/how-it-works/): down the page on every screen, zig-zagging around a centre line on
//   laptops. The line's scaleY is the scroll progress over the line itself (useScroll), so its gold
//   tip stays on a reading line 60% down the viewport, and each coin lights (0.35 → 1) as the tip
//   reaches it. The rows are equal, so coin i sits at i / (n − 1) of the line.
// Calm mode shows the whole line and every coin at once.

interface Line {
  left: number;
  top: number;
  length: number;
}

interface Geometry {
  line: Line;
  /** How far along the line each coin's centre sits, 0 to 1. */
  stops: number[];
}

const steps = () => copy.timeline.steps.map((step) => ({ ...step, body: fill(step.body, { advance: site.booking.advancePercent }) }));
const numeral = (i: number) => String(i + 1).padStart(2, "0");

/** Measures the coins' centres in the timeline's own box (rect centres don't move under a centred scale). */
function measure(el: HTMLElement, axis: "x" | "y"): Geometry | null {
  const nodes = Array.from(el.querySelectorAll<HTMLElement>(".timeline-node"));
  if (nodes.length === 0) return null;
  const box = el.getBoundingClientRect();
  const centres = nodes.map((node) => {
    const r = node.getBoundingClientRect();
    return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top };
  });
  const first = centres[0];
  const last = centres[centres.length - 1];
  const length = axis === "x" ? last.x - first.x : last.y - first.y;
  const stops = centres.map((c) => (length > 0 ? (axis === "x" ? c.x - first.x : c.y - first.y) / length : 0));
  return { line: { left: first.x, top: first.y, length }, stops };
}

/** Keeps the geometry current as the layout changes (a breakpoint, the fonts arriving). */
function useGeometry(ref: RefObject<HTMLElement | null>, axis: "x" | "y"): Geometry | null {
  const [geometry, setGeometry] = useState<Geometry | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const update = () => setGeometry(measure(el, axis));
    update();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, axis]);
  return geometry;
}

function CompactTimeline() {
  const calm = useCalmMotion();
  const laptop = useMediaQuery(LAPTOP);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInViewOnce(ref, { rootMargin: "0px 0px -20% 0px" });
  const geometry = useGeometry(ref, laptop ? "x" : "y");
  const line = geometry?.line;
  const run = calm || inView;
  const axis = laptop ? "scaleX" : "scaleY";

  return (
    <div ref={ref} className="timeline">
      {line && (
        <span
          aria-hidden="true"
          className="timeline-line"
          data-axis={laptop ? "x" : "y"}
          style={laptop ? { left: line.left, top: line.top, width: line.length } : { left: line.left, top: line.top, height: line.length }}
        >
          <m.span
            key={axis}
            className="timeline-line-fill"
            initial={calm ? false : { [axis]: 0 }}
            animate={run ? { [axis]: 1 } : undefined}
            transition={{ duration: 1.2, ease: ease.inOut }}
          />
        </span>
      )}
      <ol className="timeline-steps">
        {steps().map((step, i) => (
          <li key={step.title} className="timeline-step">
            <m.span
              aria-hidden="true"
              className="timeline-node"
              initial={calm ? false : { scale: 0.6, opacity: 0 }}
              animate={run ? { scale: 1, opacity: 1 } : undefined}
              transition={{ delay: calm ? 0 : i * 0.24, duration: 0.4, ease: ease.out }}
            >
              <KasuCoin size={48} />
            </m.span>
            <div className="timeline-text">
              <p aria-hidden="true" className="t-label text-gold-ink">
                {numeral(i)}
              </p>
              <h3 className="t-heading mt-s2 text-ivory">{step.title}</h3>
              <p className="t-small timeline-body mt-s2 text-cream-2">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function FullTimeline() {
  const calm = useCalmMotion();
  const ref = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLSpanElement>(null);
  const geometry = useGeometry(ref, "y");
  const list = steps();
  // The line's own progress past the reading line, 60% down the viewport. trackContentSize
  // re-measures when the page's height changes (the fonts arriving), so the state is right before
  // anyone scrolls.
  const { scrollYProgress } = useScroll({ target: lineRef, offset: ["start 60%", "end 60%"], trackContentSize: true });
  const [lit, setLit] = useState(1);

  const update = useCallback(
    (p: number) => {
      if (!geometry) return;
      // A hair of slack, so the coin under the tip lights on the frame the tip reaches its centre.
      setLit(geometry.stops.filter((stop) => p >= stop - 0.002).length);
    },
    [geometry],
  );
  useMotionValueEvent(scrollYProgress, "change", update);
  useEffect(() => update(scrollYProgress.get()), [update, scrollYProgress]);

  const line = geometry?.line;
  return (
    <div ref={ref} className="timeline timeline-full">
      <span
        ref={lineRef}
        aria-hidden="true"
        className="timeline-line"
        data-axis="y"
        style={line ? { left: line.left, top: line.top, height: line.length } : { visibility: "hidden" }}
      >
        <m.span className="timeline-line-fill" style={calm ? undefined : { scaleY: scrollYProgress }} />
      </span>
      <ol className="timeline-steps">
        {list.map((step, i) => (
          <li key={step.title} className="timeline-step" data-lit={calm || i < lit || undefined}>
            <span aria-hidden="true" className="timeline-node">
              <span className="timeline-glow" />
              <KasuCoin size={72} className="timeline-coin" />
            </span>
            <span aria-hidden="true" className="numeral-outline timeline-numeral">
              {numeral(i)}
            </span>
            <div className="timeline-text">
              <p aria-hidden="true" className="t-label timeline-label text-gold-ink">
                {numeral(i)}
              </p>
              <h2 className="t-title timeline-title text-ivory">{step.title}</h2>
              <p className="t-lead timeline-body text-cream-2">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function StepTimeline({ variant = "compact" }: { variant?: "compact" | "full" }) {
  return variant === "full" ? <FullTimeline /> : <CompactTimeline />;
}
