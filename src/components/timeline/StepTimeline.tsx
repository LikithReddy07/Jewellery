import { useLayoutEffect, useRef, useState } from "react";
import { m } from "framer-motion";
import { site } from "../../config/catalog";
import { copy, fill } from "../../lib/copy";
import { ease, useCalmMotion } from "../../lib/motion";
import { useInViewOnce } from "../../lib/useInViewOnce";
import { LAPTOP, useMediaQuery } from "../../lib/useMediaQuery";
import { KasuCoin } from "../motifs/KasuCoin";

// How renting works as five kasu coins on a gold line (design 1.10 Home §6, 7.2 "Timeline extras").
// Compact (home): across on laptops and down the left on phones and tablets. The line runs from the
// first coin's centre to the last one's (measured, since the steps' text sets the spacing). When it
// first comes into view the line draws itself from its start (scaleX on laptops, scaleY below,
// 1.2s, ease.inOut) and each coin pops in (scale 0.6 → 1) 0.24s after the one before. Calm mode
// shows the whole line and every coin at once.

interface Line {
  left: number;
  top: number;
  length: number;
}

export function StepTimeline() {
  const calm = useCalmMotion();
  const laptop = useMediaQuery(LAPTOP);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInViewOnce(ref, { rootMargin: "0px 0px -20% 0px" });
  const [line, setLine] = useState<Line | null>(null);
  const run = calm || inView;
  const axis = laptop ? "scaleX" : "scaleY";

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const measure = () => {
      const nodes = Array.from(el.querySelectorAll<HTMLElement>(".timeline-node"));
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (!first || !last) return;
      const box = el.getBoundingClientRect();
      const a = first.getBoundingClientRect();
      const b = last.getBoundingClientRect();
      // Centres, without the nodes' own pop-in scale (rect centres don't move under a centred scale).
      const ax = a.left + a.width / 2 - box.left;
      const ay = a.top + a.height / 2 - box.top;
      const bx = b.left + b.width / 2 - box.left;
      const by = b.top + b.height / 2 - box.top;
      setLine({ left: ax, top: ay, length: laptop ? bx - ax : by - ay });
    };
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [laptop]);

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
        {copy.timeline.steps.map((step, i) => (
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
                {String(i + 1).padStart(2, "0")}
              </p>
              <h3 className="t-heading mt-s2 text-ivory">{step.title}</h3>
              <p className="t-small timeline-body mt-s2 text-cream-2">{fill(step.body, { advance: site.booking.advancePercent })}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
