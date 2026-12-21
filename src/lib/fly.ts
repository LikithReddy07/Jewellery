import { useSyncExternalStore } from "react";

// Into the bag (design 7.2 moment 6). A fire-and-forget WAAPI clone, outside the React tree, in
// #overlay-root (z 85):
// - the source: a card's or the gallery's <img> (its currentSrc and rect), or, from a button with
//   no photo (the sticky bar, "Add the whole look", "Add all"), a 40px kasu coin;
// - the target: the first visible [data-bag-target], the header Bag on laptops, the tab bar Bag
//   on phones and tablets;
// - 650ms: the outer box moves on x (ease.inOut), the middle on y with a curve that lifts before
//   it drops (cubic-bezier(0.55, −0.4, 0.7, 1)), and the photo scales to 0.16 (ease.in), holding
//   full opacity to 80% and fading out by the end;
// - at 600ms the spark plays at the target and the badge takes the new count, so it bumps as the
//   clone lands rather than when the button is pressed. Until then the badge holds back the pieces
//   in flight (useHeldCount); the Bag button's accessible name always has the real count;
// - several pieces at once fly up to 6 clones, 90ms apart.
// The clone is removed when its animations finish, and in a finally when they are cancelled or
// fail. The caller shows the toast instead whenever flyToBag() returns false: calm mode, no WAAPI,
// no visible target, an open overlay over the target, or a source with no box.

const FLIGHT_MS = 650;
const LAND_MS = 600;
const STAGGER_MS = 90;
const MAX_CLONES = 6;
const COIN_PX = 40;
const END_SCALE = 0.16;
const EASE_X = "cubic-bezier(0.65, 0, 0.35, 1)"; // ease.inOut
const EASE_ARC = "cubic-bezier(0.55, -0.4, 0.7, 1)";
const EASE_SCALE = "cubic-bezier(0.5, 0, 0.75, 0)"; // ease.in

// The pieces in flight, held back from the badge until their clone lands.

let held = 0;
const heldListeners = new Set<() => void>();

function setHeld(next: number): void {
  held = Math.max(0, next);
  heldListeners.forEach((listener) => listener());
}

function subscribeHeld(listener: () => void): () => void {
  heldListeners.add(listener);
  return () => heldListeners.delete(listener);
}

/** How many added pieces are still flying; the bag badge shows count minus this. */
export function useHeldCount(): number {
  return useSyncExternalStore(
    subscribeHeld,
    () => held,
    () => 0,
  );
}

// Sparks at the target, drawn by FlyLayer.

export interface Spark {
  id: number;
  x: number;
  y: number;
}

let sparks: readonly Spark[] = [];
let sparkSeq = 0;
const sparkListeners = new Set<() => void>();

function setSparks(next: readonly Spark[]): void {
  sparks = next;
  sparkListeners.forEach((listener) => listener());
}

function subscribeSparks(listener: () => void): () => void {
  sparkListeners.add(listener);
  return () => sparkListeners.delete(listener);
}

export function useSparks(): readonly Spark[] {
  return useSyncExternalStore(
    subscribeSparks,
    () => sparks,
    () => sparks,
  );
}

export function removeSpark(id: number): void {
  setSparks(sparks.filter((s) => s.id !== id));
}

// The flight.

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

type Source = { kind: "photo"; src: string; box: Box } | { kind: "coin"; box: Box };

const hasArea = (r: DOMRect): boolean => r.width > 0 && r.height > 0;
const onScreen = (r: DOMRect): boolean => r.bottom > 0 && r.right > 0 && r.top < window.innerHeight && r.left < window.innerWidth;
const centre = (b: Box) => ({ x: b.left + b.width / 2, y: b.top + b.height / 2 });

function targetBox(): Box | null {
  for (const el of document.querySelectorAll<HTMLElement>("[data-bag-target]")) {
    const link = el.getBoundingClientRect();
    if (!hasArea(link) || !onScreen(link)) continue;
    // The potli icon inside, so the clone lands on the bag and not between it and its label.
    const icon = el.querySelector("svg")?.getBoundingClientRect();
    return icon && hasArea(icon) ? icon : link;
  }
  return null;
}

function sourceOf(source: Element): Source | null {
  const img = source instanceof HTMLImageElement ? source : source.querySelector("img");
  if (img) {
    const r = img.getBoundingClientRect();
    const src = img.currentSrc || img.src;
    if (src && hasArea(r) && onScreen(r)) return { kind: "photo", src, box: r };
  }
  const r = source.getBoundingClientRect();
  if (!hasArea(r) || !onScreen(r)) return null;
  const c = centre(r);
  return { kind: "coin", box: { left: c.x - COIN_PX / 2, top: c.y - COIN_PX / 2, width: COIN_PX, height: COIN_PX } };
}

/** The 40px kasu coin FlyLayer keeps in a hidden template, so no markup is built by hand. */
function coinNode(): Element {
  const template = document.querySelector("[data-fly-coin] svg");
  if (template) return template.cloneNode(true) as Element;
  const dot = document.createElement("span");
  dot.className = "fly-coin-fallback";
  return dot;
}

function launch(from: Source, to: Box, root: HTMLElement, release: number): void {
  let landed = false;
  const land = () => {
    if (landed) return;
    landed = true;
    setHeld(held - release);
    const c = centre(to);
    setSparks([...sparks, { id: ++sparkSeq, x: c.x, y: c.y }]);
  };
  const landTimer = window.setTimeout(land, LAND_MS);
  const outer = document.createElement("div");
  try {
    outer.className = "fly-x";
    outer.setAttribute("aria-hidden", "true");
    const middle = document.createElement("div");
    middle.className = "fly-y";
    let body: Element;
    if (from.kind === "photo") {
      const img = document.createElement("img");
      img.className = "fly-s arch";
      img.alt = "";
      img.decoding = "sync";
      img.src = from.src;
      body = img;
    } else {
      body = coinNode();
      body.classList.add("fly-s", "fly-coin");
    }
    // The box is set once through CSSOM (allowed by the CSP); only transforms and opacity animate.
    outer.style.left = `${from.box.left}px`;
    outer.style.top = `${from.box.top}px`;
    outer.style.width = `${from.box.width}px`;
    outer.style.height = `${from.box.height}px`;
    middle.appendChild(body);
    outer.appendChild(middle);
    root.appendChild(outer);

    const a = centre(from.box);
    const b = centre(to);
    const timing: KeyframeAnimationOptions = { duration: FLIGHT_MS, fill: "forwards" };
    const animations = [
      outer.animate([{ transform: "translateX(0)" }, { transform: `translateX(${b.x - a.x}px)` }], { ...timing, easing: EASE_X }),
      middle.animate([{ transform: "translateY(0)" }, { transform: `translateY(${b.y - a.y}px)` }], { ...timing, easing: EASE_ARC }),
      body.animate([{ transform: "scale(1)" }, { transform: `scale(${END_SCALE})` }], { ...timing, easing: EASE_SCALE }),
      body.animate([{ opacity: 1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { ...timing, easing: "linear" }),
    ];
    void Promise.all(animations.map((anim) => anim.finished))
      .catch(() => undefined)
      .finally(() => {
        outer.remove();
        window.clearTimeout(landTimer);
        land();
      });
  } catch {
    outer.remove();
    window.clearTimeout(landTimer);
    land();
  }
}

/**
 * Flies `count` pieces (up to 6 clones) from `source` into the bag. Returns false, and does
 * nothing, when it can't fly; the caller then shows its toast.
 */
export function flyToBag(source: Element | null, count = 1): boolean {
  if (!source || typeof Element === "undefined" || !("animate" in Element.prototype)) return false;
  // An open overlay covers the bag button with its scrim (and makes it inert).
  if (document.documentElement.hasAttribute("data-overlay")) return false;
  const root = document.getElementById("overlay-root");
  const to = targetBox();
  const from = sourceOf(source);
  if (!root || !to || !from) return false;
  const n = Math.max(1, Math.floor(count));
  const clones = Math.min(n, MAX_CLONES);
  setHeld(held + n);
  for (let i = 0; i < clones; i++) {
    // The last clone lands the rest, so the badge ends on the real count.
    const release = i === clones - 1 ? n - (clones - 1) : 1;
    if (i === 0) launch(from, to, root, release);
    else window.setTimeout(() => launch(from, to, root, release), i * STAGGER_MS);
  }
  return true;
}
