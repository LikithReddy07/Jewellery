import { useLayoutEffect, useRef, useState } from "react";

// Seamless pages (design 7.2 moment 7): a piece card's photo flies into the piece page's main photo.
// A fire-and-forget WAAPI clone outside the React tree, in #overlay-root, like the flight into the
// bag (fly.ts).
// - start(): on a plain click of a piece card's link, clone the card's photo at its rect (arch
//   radius, alt="", aria-hidden) and remember where it came from. The link then navigates as usual.
// - PageTransition gives the entering page an opacity-only enter while a handoff is pending, so the
//   main photo's rect is final when it mounts (a 14px rise would land the clone 14px low).
// - land(): the piece gallery measures its main photo in useLayoutEffect and the clone FLIPs onto
//   it: one style write moves its box to the destination, and an animation from the card's rect
//   (a translate and one uniform scale; both boxes are 4:5 arches) to none plays in the same task,
//   520ms on ease.standard. Then the main photo shows (80ms) and the clone is removed.
// - A page that hasn't landed within 1200ms (a slow chunk) fades the clone out over 200ms, and so
//   does navigating anywhere else first.
// Calm mode never starts one (the caller checks), and nor does a browser without WAAPI.

const LAND_MS = 520;
const TIMEOUT_MS = 1200;
const FADE_MS = 200;
const REVEAL_MS = 80;
const EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)"; // ease.standard

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface Flight {
  code: string;
  /** The piece page's pathname, for "navigating anywhere else clears it". */
  path: string;
  src: string;
  from: Box;
  clone: HTMLImageElement;
  timer: number;
  landing: boolean;
  onArrive: (() => void) | null;
}

let flight: Flight | null = null;

const hasArea = (r: Box): boolean => r.width > 0 && r.height > 0;
const onScreen = (r: DOMRect): boolean => r.bottom > 0 && r.right > 0 && r.top < window.innerHeight && r.left < window.innerWidth;

/** Takes the clone away, at once or with a 200ms fade, and forgets the flight. */
function finish(f: Flight, fade: boolean): void {
  window.clearTimeout(f.timer);
  if (flight === f) flight = null;
  const clone = f.clone;
  if (!fade) {
    clone.remove();
    return;
  }
  try {
    const out = clone.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE_MS, easing: "linear", fill: "forwards" });
    void out.finished.catch(() => undefined).finally(() => clone.remove());
  } catch {
    clone.remove();
  }
}

export const handoff = {
  /** A piece card's link was clicked: clone its photo (`box`, the Picture box) over the page. */
  start(code: string, path: string, box: Element | null): void {
    if (flight) finish(flight, false);
    if (!box || typeof Element === "undefined" || !("animate" in Element.prototype)) return;
    const img = box.querySelector<HTMLImageElement>("img:not(.picture-underlay)");
    const root = document.getElementById("overlay-root");
    // The box, not the image: on hover the image is scaled 1.04 inside it.
    const rect = box.getBoundingClientRect();
    const src = img && img.naturalWidth > 0 ? img.currentSrc || img.src : "";
    if (!root || !src || !hasArea(rect) || !onScreen(rect)) return;

    const clone = document.createElement("img");
    clone.className = "handoff-clone arch";
    clone.alt = "";
    clone.setAttribute("aria-hidden", "true");
    clone.decoding = "sync";
    clone.draggable = false;
    clone.src = src;
    // The box is set through the CSSOM (allowed by the CSP); only transform and opacity animate.
    clone.style.left = `${rect.left}px`;
    clone.style.top = `${rect.top}px`;
    clone.style.width = `${rect.width}px`;
    clone.style.height = `${rect.height}px`;
    root.appendChild(clone);

    const f: Flight = {
      code,
      path,
      src,
      from: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
      clone,
      timer: 0,
      landing: false,
      onArrive: null,
    };
    f.timer = window.setTimeout(() => {
      if (!f.landing) finish(f, true);
    }, TIMEOUT_MS);
    flight = f;
  },

  /** True from start() until the clone has gone, for any piece or for `code`. */
  pending(code?: string): boolean {
    return flight !== null && (code === undefined || flight.code === code);
  },

  /** The card photo's URL, already loaded, for the main photo's underlay. */
  src(code: string): string | null {
    return flight !== null && flight.code === code ? flight.src : null;
  },

  /**
   * The main photo of `code` has mounted at `to` (its viewport rect): FLIP the clone onto it.
   * `onArrive` runs when it lands. False when there is nothing to land, so the caller shows its
   * photo at once.
   */
  land(code: string, to: DOMRect, onArrive: () => void): boolean {
    const f = flight;
    if (!f || f.code !== code) return false;
    f.onArrive = onArrive;
    if (f.landing) return true; // the same mount again (StrictMode runs layout effects twice in DEV)
    if (!hasArea(to)) {
      finish(f, true);
      return false;
    }
    window.clearTimeout(f.timer);
    f.landing = true;
    const { clone, from } = f;
    try {
      // Last: the clone's box on the destination, in one write.
      clone.style.transformOrigin = "0 0";
      clone.style.left = `${to.left}px`;
      clone.style.top = `${to.top}px`;
      clone.style.width = `${to.width}px`;
      clone.style.height = `${to.height}px`;
      // Invert and play in the same task, so no frame paints the clone at `to` untransformed.
      const dx = from.left - to.left;
      const dy = from.top - to.top;
      const s = from.width / to.width;
      const flip = clone.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${s})` }, { transform: "none" }], {
        duration: LAND_MS,
        easing: EASE,
        fill: "both",
      });
      flip.finished.then(
        () => {
          f.onArrive?.();
          window.setTimeout(() => finish(f, false), REVEAL_MS);
        },
        () => {
          f.onArrive?.();
          finish(f, false);
        },
      );
    } catch {
      f.onArrive?.();
      finish(f, false);
    }
    return true;
  },

  /** A navigation to `pathname`: anywhere but the piece being flown to clears the handoff. */
  navigated(pathname: string): void {
    if (flight && flight.path !== pathname) {
      flight.onArrive?.();
      finish(flight, true);
    }
  },
};

/**
 * The piece gallery's side of the handoff, for its first photo: while a handoff to `code` is
 * pending the photo mounts hidden with the card's photo as its underlay, measures itself and lands
 * the clone, then shows.
 */
export function useHandoffArrival(code: string) {
  const [underlay] = useState(() => (handoff.pending(code) ? handoff.src(code) : null));
  const [hidden, setHidden] = useState(underlay !== null);
  const boxRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (underlay === null) return;
    const el = boxRef.current;
    const landing = el !== null && handoff.land(code, el.getBoundingClientRect(), () => setHidden(false));
    if (!landing) setHidden(false);
  }, [code, underlay]);

  return { boxRef, hidden, underlay };
}
