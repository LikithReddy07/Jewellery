import { createContext, useCallback, useEffect, useRef, type PointerEvent as ReactPointerEvent } from "react";
import { useSpring, type MotionValue } from "framer-motion";
import { springs, useCalmMotion } from "../../lib/motion";
import { POINTER_FX, useMediaQuery } from "../../lib/useMediaQuery";

// Magnetic buttons (design 7.2 moment 8), for the primary CTAs only: the hero, Add to bag, Send
// booking request and the final CTA. While the pointer is over the button it leans towards it,
// x = clamp((px − cx) × 0.28, −10, 10) and the same for y, and its label leans an extra half of
// that, a small parallax. On leave both return on springs.magnetic. Pointer effects need a laptop
// width and a fine pointer (review finding 26), and calm mode turns them off.

const PULL = 0.28;
const MAX = 10;
const LABEL = 0.5;

const clamp = (n: number) => Math.max(-MAX, Math.min(MAX, n));

export interface MagneticLabelValues {
  x: MotionValue<number>;
  y: MotionValue<number>;
}

/** The label's extra lean, from the nearest Magnetic (null outside one, or while it is off). */
export const MagneticLabelContext = createContext<MagneticLabelValues | null>(null);

export function useMagnetic() {
  const calm = useCalmMotion();
  const enabled = useMediaQuery(POINTER_FX) && !calm;
  const x = useSpring(0, springs.magnetic);
  const y = useSpring(0, springs.magnetic);
  const lx = useSpring(0, springs.magnetic);
  const ly = useSpring(0, springs.magnetic);
  /** The button's centre without the current lean, measured when the pointer comes in. */
  const centre = useRef<{ x: number; y: number } | null>(null);

  const release = useCallback(() => {
    centre.current = null;
    x.set(0);
    y.set(0);
    lx.set(0);
    ly.set(0);
  }, [x, y, lx, ly]);

  useEffect(() => {
    if (!enabled) release();
  }, [enabled, release]);

  const onPointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    if (!enabled || e.pointerType === "touch") return;
    if (!centre.current) {
      const r = e.currentTarget.getBoundingClientRect();
      centre.current = { x: r.left + r.width / 2 - x.get(), y: r.top + r.height / 2 - y.get() };
    }
    const dx = clamp((e.clientX - centre.current.x) * PULL);
    const dy = clamp((e.clientY - centre.current.y) * PULL);
    x.set(dx);
    y.set(dy);
    lx.set(dx * LABEL);
    ly.set(dy * LABEL);
  };

  return {
    enabled,
    style: { x, y },
    label: { x: lx, y: ly },
    handlers: { onPointerMove, onPointerLeave: release, onPointerCancel: release },
  };
}
