import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType, type Location } from "react-router";
import { isRecord, parseJson, readKey, writeKey } from "../../lib/storage";
import { pageTransition, routeAnnouncer } from "./route-events";

// Scroll positions across page changes (design 3.4, review finding 11).
// - A new page (PUSH or REPLACE with a new pathname) starts at the top. The jump happens when the
//   old page has finished fading out, so the exiting page never moves.
// - A #hash is resolved once the new page has mounted, retrying for up to 10 frames, because a lazy
//   page may still be loading when the old one has gone.
// - Back and Forward (POP) restore the saved position once the page has mounted, retrying for up
//   to 10 frames until the document is tall enough. A reload restores it too.
// - Changes to only the search params or only the overlay state leave the scroll alone.
// - Positions are saved per history entry, under its key plus its path and search. React Router
//   gives every document's first entry the key "default", so with the key alone a page loaded by
//   address or bookmark in the same tab would open at the previous page's position.

const SCROLL_KEY = "jw.scroll.v1";
const MAX_ENTRIES = 50;
const MAX_FRAMES = 10;

type Pending = { kind: "top"; hash: string } | { kind: "restore"; y: number; hash: string };

/** The key a history entry's position is saved under. */
function entryKey(location: Location): string {
  return `${location.key}|${location.pathname}${location.search}`;
}

function loadPositions(): Map<string, number> {
  const raw = readKey(SCROLL_KEY, "session");
  const data = raw === null ? undefined : parseJson(raw);
  const map = new Map<string, number>();
  if (isRecord(data)) {
    for (const [key, y] of Object.entries(data)) if (typeof y === "number" && Number.isFinite(y) && y >= 0) map.set(key, y);
  }
  return map;
}

function savePositions(map: Map<string, number>): void {
  while (map.size > MAX_ENTRIES) {
    const oldest = map.keys().next().value;
    if (oldest === undefined) break;
    map.delete(oldest);
  }
  writeKey(SCROLL_KEY, JSON.stringify(Object.fromEntries(map)), "session");
}

function scrollToY(y: number): void {
  window.scrollTo({ top: y, left: 0, behavior: "instant" });
}

/** Retries for up to 10 frames until the page is tall enough, then scrolls as far as it can. */
function restore(y: number): void {
  let frames = 0;
  const step = () => {
    const room = document.documentElement.scrollHeight - window.innerHeight;
    if (room >= y || frames >= MAX_FRAMES) scrollToY(Math.min(y, Math.max(0, room)));
    else {
      frames++;
      requestAnimationFrame(step);
    }
  };
  step();
}

/**
 * The target's top in the document from its layout offsets, minus its scroll-margin-top. Layout
 * offsets ignore transforms, so the page's 14px rise while it fades in doesn't skew the result,
 * as it would with scrollIntoView or getBoundingClientRect.
 */
function documentTop(el: HTMLElement): number {
  let top = 0;
  for (let node: HTMLElement | null = el; node; node = node.offsetParent as HTMLElement | null) top += node.offsetTop;
  return top - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0);
}

/** Scrolls to the #hash target, retrying for up to 10 frames while it doesn't exist yet. */
function scrollToHash(hash: string): void {
  let id: string;
  try {
    id = decodeURIComponent(hash.slice(1));
  } catch {
    return; // a malformed escape names no element
  }
  if (!id) return;
  let frames = 0;
  const step = () => {
    const target = document.getElementById(id);
    if (target) scrollToY(Math.max(0, documentTop(target)));
    else if (frames++ < MAX_FRAMES) requestAnimationFrame(step);
  };
  step();
}

function initialPending(location: Location, positions: Map<string, number>): Pending | null {
  const saved = positions.get(entryKey(location));
  if (saved !== undefined) return { kind: "restore", y: saved, hash: "" };
  return location.hash ? { kind: "top", hash: location.hash } : null;
}

export function ScrollManager() {
  const location = useLocation();
  const navType = useNavigationType();
  const positions = useRef<Map<string, number> | null>(null);
  if (positions.current === null) positions.current = loadPositions();
  const previous = useRef<Location>(location);
  const pending = useRef<Pending | null>(initialPending(location, positions.current));

  useEffect(() => {
    try {
      window.history.scrollRestoration = "manual";
    } catch {
      // Not supported: the browser restores on its own, which is harmless.
    }
  }, []);

  useLayoutEffect(() => {
    const before = previous.current;
    const left = entryKey(before);
    if (left === entryKey(location)) return;
    previous.current = location;
    const map = positions.current;
    if (map) {
      // The page being left is still on screen (the new one waits for its exit), so this is its position.
      map.delete(left);
      map.set(left, window.scrollY);
      savePositions(map);
    }
    if (before.pathname === location.pathname) return;
    pending.current =
      navType === "POP" ? { kind: "restore", y: map?.get(entryKey(location)) ?? 0, hash: location.hash } : { kind: "top", hash: location.hash };
  }, [location, navType]);

  // A reload or a tab close keeps the position of the page on screen.
  useEffect(() => {
    const onPageHide = () => {
      const map = positions.current;
      if (!map) return;
      const key = entryKey(previous.current);
      map.delete(key);
      map.set(key, window.scrollY);
      savePositions(map);
    };
    window.addEventListener("pagehide", onPageHide);
    return () => window.removeEventListener("pagehide", onPageHide);
  }, []);

  useEffect(
    () =>
      pageTransition.onExited(() => {
        const p = pending.current;
        if (p?.kind === "top") scrollToY(0);
      }),
    [],
  );

  // A layout effect, not a passive one: the first commit usually holds the first page (main.tsx
  // waits up to a second for its chunk), and its PageTitle reports ready in its own layout
  // effect. This one runs first, because the shell renders ScrollManager before PageTransition,
  // so a #hash or a reload's saved position on the first page isn't missed.
  useLayoutEffect(
    () =>
      routeAnnouncer.onReady(() => {
        const p = pending.current;
        if (!p) return;
        pending.current = null;
        if (p.kind === "restore") restore(p.y);
        else if (p.hash) scrollToHash(p.hash);
      }),
    [],
  );

  return null;
}
