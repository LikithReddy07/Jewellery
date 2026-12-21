import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { m, useMotionValue, useSpring } from "framer-motion";
import { copy } from "../../lib/copy";
import { springs } from "../../lib/motion";

// The gold cursor ring (design 7.2 moment 8). Its own lazy chunk, mounted by AppShell only with a
// laptop width, a fine pointer and full motion (review finding 26). A fixed 36px ring follows the
// pointer on springs.cursor, in #overlay-root above everything (z 90, review finding 13).
// - Its colour is the hovered element's surface: gold-3 on dark, gold-1 on light. Two stacked
//   circles crossfade, so the colour itself never animates.
// - Over [data-cursor="view"] (piece, collection and look cards) it scales to 72px, a noir disc
//   fades in behind it and "View" fades in on top, unscaled.
// - It shrinks to 0.85 while a button is pressed, and hides over form fields, over
//   [data-cursor="none"] (the loupe while its lens shows) and when the pointer leaves the window.
// The native cursor always stays: the ring never replaces it.

type Surface = "dark" | "light";

interface RingState {
  shown: boolean;
  view: boolean;
  surface: Surface;
  pressed: boolean;
}

const HIDE_OVER = 'input, select, textarea, [contenteditable="true"], [data-cursor="none"]';
const FADE = { duration: 0.16, ease: "linear" } as const;

export default function CursorRing() {
  const px = useMotionValue(-100);
  const py = useMotionValue(-100);
  const x = useSpring(px, springs.cursor);
  const y = useSpring(py, springs.cursor);
  const [state, setState] = useState<RingState>({ shown: false, view: false, surface: "dark", pressed: false });
  const last = useRef<EventTarget | null>(null);
  const placed = useRef(false);

  useEffect(() => {
    const update = (patch: Partial<RingState>) =>
      setState((s) => {
        const next = { ...s, ...patch };
        return next.shown === s.shown && next.view === s.view && next.surface === s.surface && next.pressed === s.pressed ? s : next;
      });

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      if (!placed.current) {
        // The first move puts the ring under the pointer at once, instead of flying in from a corner.
        placed.current = true;
        x.jump(e.clientX);
        y.jump(e.clientY);
      }
      px.set(e.clientX);
      py.set(e.clientY);
      if (e.target === last.current) return;
      last.current = e.target;
      const el = e.target instanceof Element ? e.target : null;
      const surface = el?.closest("[data-surface]")?.getAttribute("data-surface") === "light" ? "light" : "dark";
      update({ shown: !el?.closest(HIDE_OVER), view: Boolean(el?.closest('[data-cursor="view"]')), surface });
    };
    // The loupe sets data-cursor="none" on the photo under a still pointer, so look again on change.
    const recheck = () => {
      last.current = null;
    };
    const onOut = (e: PointerEvent) => {
      if (e.relatedTarget === null) {
        last.current = null;
        update({ shown: false, pressed: false });
      }
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "touch") update({ pressed: true });
    };
    const onUp = () => update({ pressed: false });
    const onBlur = () => update({ shown: false, pressed: false });

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerout", onOut, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onUp, { passive: true });
    window.addEventListener("blur", onBlur);
    const observer = new MutationObserver(recheck);
    observer.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["data-cursor"] });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerout", onOut);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("blur", onBlur);
      observer.disconnect();
    };
  }, [px, py, x, y]);

  const root = document.getElementById("overlay-root");
  if (!root) return null;
  const scale = (state.view ? 2 : 1) * (state.pressed ? 0.85 : 1);
  return createPortal(
    <m.div aria-hidden="true" className="cursor-ring" style={{ x, y }} initial={false} animate={{ opacity: state.shown ? 1 : 0 }} transition={FADE}>
      <m.span className="cursor-ring-disc" initial={false} animate={{ opacity: state.view ? 1 : 0 }} transition={FADE} />
      <m.span className="cursor-ring-scale" initial={false} animate={{ scale }} transition={springs.ui}>
        <svg viewBox="0 0 36 36" width="36" height="36" focusable="false" className="cursor-ring-svg">
          <m.circle
            cx="18"
            cy="18"
            r="17"
            className="cursor-ring-dark"
            initial={false}
            animate={{ opacity: state.surface === "dark" ? 1 : 0 }}
            transition={FADE}
          />
          <m.circle
            cx="18"
            cy="18"
            r="17"
            className="cursor-ring-light"
            initial={false}
            animate={{ opacity: state.surface === "light" ? 1 : 0 }}
            transition={FADE}
          />
        </svg>
      </m.span>
      <m.span className="cursor-ring-label" initial={false} animate={{ opacity: state.view ? 1 : 0 }} transition={FADE}>
        {copy.cursor.view}
      </m.span>
    </m.div>,
    root,
  );
}
