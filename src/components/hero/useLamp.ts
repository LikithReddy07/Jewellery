import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { useMotionValue, useSpring, type MotionValue } from "framer-motion";
import { springs } from "../../lib/motion";

// The jeweller's lamp (design 7.2 moment 1): where the light is, in px inside the hero, and the
// geometry the spotlight, the bloom and the glints are drawn from.
// - follow (a laptop width and a fine pointer, review finding 26): the lamp follows the pointer
//   across the hero on springs.lamp, from a hero rect cached on pointerenter, resize and scroll,
//   and goes back to the photo's centre when the pointer leaves.
// - sweep (touch, or DEV ?lamp=sweep): it wanders a Lissajous path around the photo's centre,
//   x = cx + 0.28w·sin(2πt/9000), y = cy + 0.18h·sin(2πt/4500 + π/2), with w and h the photo's.
//   A finger on the hero takes the lamp; pan-y keeps vertical scrolling native, and a scroll
//   (pointercancel) counts as lifting the finger. 1.8s after the last touch the sweep resumes from
//   where the lamp is, by shifting its phase. The loop stops while the hero is offscreen.
// - calm: no lamp motion at all; it stays on the photo's centre.
// It starts on the photo's centre, so the LCP photo is lit from the first frame.

export interface HeroGeometry {
  /** The hero's size. */
  w: number;
  h: number;
  /** The arch window (the photo) inside the hero. */
  px: number;
  py: number;
  pw: number;
  ph: number;
  /** The lamp's lit radius in px: 220 on laptops, 150 below. */
  core: number;
}

const SWEEP_X_MS = 9000;
const SWEEP_Y_MS = 4500;
const RESUME_MS = 1800;

/** Measures the hero and its photo window whenever either changes size. */
export function useHeroGeometry(hero: RefObject<HTMLElement | null>, photo: RefObject<HTMLElement | null>, laptop: boolean): HeroGeometry | null {
  const [geo, setGeo] = useState<HeroGeometry | null>(null);
  useLayoutEffect(() => {
    const h = hero.current;
    const p = photo.current;
    if (!h || !p) return undefined;
    const measure = () => {
      const hr = h.getBoundingClientRect();
      const pr = p.getBoundingClientRect();
      // Both rects share the page's transforms (its rise on enter), so their difference doesn't.
      const next: HeroGeometry = {
        w: h.offsetWidth,
        h: h.offsetHeight,
        px: pr.left - hr.left,
        py: pr.top - hr.top,
        pw: pr.width,
        ph: pr.height,
        core: laptop ? 220 : 150,
      };
      setGeo((g) =>
        g && g.w === next.w && g.h === next.h && g.px === next.px && g.py === next.py && g.pw === next.pw && g.ph === next.ph && g.core === next.core
          ? g
          : next,
      );
    };
    measure();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(h);
    observer.observe(p);
    return () => observer.disconnect();
  }, [hero, photo, laptop]);
  return geo;
}

interface LampOptions {
  mode: "follow" | "sweep" | "still";
  /** False while the hero is offscreen: the sweep loop stops. */
  visible: boolean;
}

export interface Lamp {
  x: MotionValue<number>;
  y: MotionValue<number>;
}

export function useLamp(hero: RefObject<HTMLElement | null>, geo: HeroGeometry | null, { mode, visible }: LampOptions): Lamp {
  const tx = useMotionValue(0);
  const ty = useMotionValue(0);
  const x = useSpring(tx, springs.lamp);
  const y = useSpring(ty, springs.lamp);
  const geoRef = useRef(geo);
  geoRef.current = geo;
  const placed = useRef(false);
  /** True while the pointer (follow) or a finger (sweep) holds the lamp. */
  const held = useRef(false);

  // The photo's centre: the lamp's home, and its first position (no spring from 0,0).
  useLayoutEffect(() => {
    if (!geo) return;
    const cx = geo.px + geo.pw / 2;
    const cy = geo.py + geo.ph / 2;
    if (!placed.current || mode === "still") {
      placed.current = true;
      tx.jump(cx);
      ty.jump(cy);
      x.jump(cx);
      y.jump(cy);
    } else if (!held.current && mode === "follow") {
      tx.set(cx);
      ty.set(cy);
    }
  }, [geo, mode, tx, ty, x, y]);

  // Follow the pointer.
  useEffect(() => {
    const el = hero.current;
    if (!el || mode !== "follow") return undefined;
    let rect = el.getBoundingClientRect();
    let frame = 0;
    const refresh = () => {
      frame = 0;
      rect = el.getBoundingClientRect();
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(refresh);
    };
    const home = () => {
      const g = geoRef.current;
      held.current = false;
      if (!g) return;
      tx.set(g.px + g.pw / 2);
      ty.set(g.py + g.ph / 2);
    };
    const onEnter = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      rect = el.getBoundingClientRect();
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      held.current = true;
      tx.set(e.clientX - rect.left);
      ty.set(e.clientY - rect.top);
    };
    el.addEventListener("pointerenter", onEnter, { passive: true });
    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerleave", home, { passive: true });
    window.addEventListener("resize", queue, { passive: true });
    window.addEventListener("scroll", queue, { passive: true });
    return () => {
      el.removeEventListener("pointerenter", onEnter);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", home);
      window.removeEventListener("resize", queue);
      window.removeEventListener("scroll", queue);
      cancelAnimationFrame(frame);
      home();
    };
  }, [hero, mode, tx, ty]);

  // Sweep, with a finger taking over.
  const phase = useRef(0);
  const lastTouch = useRef(-Infinity);
  useEffect(() => {
    const el = hero.current;
    if (!el || mode !== "sweep") return undefined;
    let rect = el.getBoundingClientRect();
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "touch") return;
      rect = el.getBoundingClientRect();
      held.current = true;
      tx.set(e.clientX - rect.left);
      ty.set(e.clientY - rect.top);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "touch" || !held.current) return;
      tx.set(e.clientX - rect.left);
      ty.set(e.clientY - rect.top);
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerType !== "touch" || !held.current) return;
      held.current = false;
      lastTouch.current = performance.now();
    };
    el.addEventListener("pointerdown", onDown, { passive: true });
    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerup", onUp, { passive: true });
    // A mostly vertical drag becomes a scroll: the browser cancels the pointer.
    el.addEventListener("pointercancel", onUp, { passive: true });
    return () => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      held.current = false;
    };
  }, [hero, mode, tx, ty]);

  useEffect(() => {
    if (mode !== "sweep" || !visible) return undefined;
    let frame = 0;
    let resumed = true;
    const step = (t: number) => {
      frame = requestAnimationFrame(step);
      const g = geoRef.current;
      if (!g || held.current) {
        resumed = false;
        return;
      }
      if (t - lastTouch.current < RESUME_MS) return;
      const cx = g.px + g.pw / 2;
      const cy = g.py + g.ph / 2;
      const ax = 0.28 * g.pw;
      const ay = 0.18 * g.ph;
      if (!resumed) {
        // Pick the phase whose x is where the lamp is now, so the sweep carries on from there.
        resumed = true;
        const s = Math.max(-1, Math.min(1, (tx.get() - cx) / ax));
        phase.current = (Math.asin(s) * SWEEP_X_MS) / (2 * Math.PI) - t;
      }
      const at = t + phase.current;
      tx.set(cx + ax * Math.sin((2 * Math.PI * at) / SWEEP_X_MS));
      ty.set(cy + ay * Math.sin((2 * Math.PI * at) / SWEEP_Y_MS + Math.PI / 2));
    };
    // Start where the lamp is (the photo's centre at first), not at the path's t = 0 point.
    resumed = false;
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [mode, visible, tx, ty]);

  return { x, y };
}
