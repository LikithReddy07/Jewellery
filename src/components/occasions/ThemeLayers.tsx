import { useRef } from "react";
import { AnimatePresence, m } from "framer-motion";
import type { Theme } from "../../config/content.types";
import { cx } from "../../lib/cx";
import { ease, useCalmMotion } from "../../lib/motion";
import { THEME_CLASS } from "../../lib/themes";
import { Kolam } from "../motifs/Kolam";

// The picker's ground (design 7.2 moment 2): the selected occasion's theme as one layer, its
// gradient, an ArchRow edge in its top colour rising into the hero, and its accent Kolam at 8%.
// On a change the new layer fades in over 600ms on top of the old one, and the old one stays
// opaque until then (review finding 14), so the kumkum base never shows mid-change. Two layers
// exist during a change, one at rest. Calm mode crossfades in 120ms. The grain is a separate still
// layer above (.theme-grain), so it never doubles while two layers overlap.

export function ThemeLayers({ theme }: { theme: Theme }) {
  const calm = useCalmMotion();
  const seq = useRef({ theme, n: 0 });
  if (seq.current.theme !== theme) seq.current = { theme, n: seq.current.n + 1 };
  const fade = calm ? 0.12 : 0.6;
  return (
    <div aria-hidden="true" className="theme-layers">
      <AnimatePresence initial={false}>
        <m.div
          key={theme}
          className={cx("theme-layer", THEME_CLASS[theme])}
          // The newest layer is always on top, whatever order the exiting one keeps in the DOM.
          style={{ zIndex: seq.current.n }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: fade, ease: ease.inOut } }}
          // Held (near) solid for the whole fade, then removed. An exit to the value it already has
          // would finish at once, so it eases to 0.99, which no one can see under the new layer.
          exit={{ opacity: 0.99, transition: { duration: fade, ease: "linear" } }}
        >
          <span className="theme-layer-edge arch-row" />
          <span className="theme-layer-fill">
            <Kolam size={640} tone="accent" className="theme-layer-kolam" />
          </span>
        </m.div>
      </AnimatePresence>
    </div>
  );
}
