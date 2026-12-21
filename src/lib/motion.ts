import { createContext, useContext, useEffect, useState } from "react";

// Motion tokens (design 7.1). Only transform and opacity animate. Framer Motion takes these
// directly; CSS transitions use the same curves through Tailwind's ease-* utilities.

/** Cubic-bezier curves for tweens. */
export const ease = {
  out: [0.16, 1, 0.3, 1],
  inOut: [0.65, 0, 0.35, 1],
  standard: [0.2, 0.8, 0.2, 1],
  in: [0.5, 0, 0.75, 0],
} as const;

export const springs = {
  /** The hero lamp following the pointer. */
  lamp: { type: "spring", stiffness: 120, damping: 22, mass: 1 },
  /** The cursor ring. */
  cursor: { type: "spring", stiffness: 700, damping: 50, mass: 0.5 },
  /** Magnetic buttons pulling towards the pointer. */
  magnetic: { type: "spring", stiffness: 260, damping: 18, mass: 1 },
  /** Small UI moves: selected cards, chips, badges. */
  ui: { type: "spring", stiffness: 420, damping: 34, mass: 1 },
  /** Larger, calmer settles. */
  soft: { type: "spring", stiffness: 170, damping: 26, mass: 1 },
  /** Digit rolls (special's DigitRoll). */
  roll: { type: "spring", stiffness: 300, damping: 35, mass: 1 },
} as const;

/** Durations in seconds. */
export const dur = { micro: 0.14, ui: 0.24, page: 0.32, reveal: 0.5, sweep: 1.2 } as const;

let lampSweep = false;

/** DEV only (?lamp=sweep, already validated by src/dev/preview.ts): the hero lamp sweeps on its own, as on touch. */
export function setPreviewLampSweep(on: boolean): void {
  lampSweep = on;
}

/** True when DEV ?lamp=sweep is set. Production never sets it. */
export function previewLampSweep(): boolean {
  return lampSweep;
}

/** True when the calm (reduced-motion) variants should play: the media query, or DEV ?motion=reduce. */
export const CalmMotionContext = createContext(false);

export function useCalmMotion(): boolean {
  return useContext(CalmMotionContext);
}

const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";

/** Live prefers-reduced-motion value; false where matchMedia is missing. */
export function usePrefersReducedMotion(): boolean {
  const [reduce, setReduce] = useState(() => {
    try {
      return window.matchMedia(REDUCE_QUERY).matches;
    } catch {
      return false;
    }
  });
  useEffect(() => {
    let mq: MediaQueryList;
    try {
      mq = window.matchMedia(REDUCE_QUERY);
    } catch {
      return undefined;
    }
    const update = () => setReduce(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return reduce;
}
