import { useCallback, useEffect, useReducer, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, cancelFrame, frame, m } from "framer-motion";
import type { Photo } from "../../config/content.types";
import { cx } from "../../lib/cx";
import { ease, useCalmMotion } from "../../lib/motion";
import { FINE, LAPTOP, matchesNow } from "../../lib/useMediaQuery";
import { useUi } from "../../state/ui-context";
import { GOLD_GRADIENT_ID } from "../motifs/tone";

// The loupe on the laptop gallery's main photo (design 7.2 moment 5). A mouse or pen over the
// photo mounts a round lens at the pointer that shows the 1200w master magnified.
// - Pointer effects need both lg and a fine pointer (review finding 26), so a narrow desktop window
//   or a touch screen never gets it; the Zoom button and a click open the zoom gallery instead.
// - zoom = clamp(master width / rendered width, 1.6, 2.5). Under 1.3 there is nothing to magnify,
//   so no lens mounts and the photo keeps the native cursor.
// - The lens is position: fixed and renders through a portal into #overlay-root (review finding
//   13), so the page's 14px rise on enter can't offset it. Its position and the magnified image's
//   offset are written straight to their styles in the same call, from the photo's rect: on every
//   move, and on every frame while the lens shows, after Framer has written that frame's
//   transforms (frame.postRender). So the lens sits on the pointer and shows the spot under it,
//   exactly, while the page rises in or scrolls under a still pointer.
// - It fades and scales in (0.85 → 1, 160ms, on an inner layer so the two transforms never mix);
//   calm mode fades only. The photo hides the native cursor only while the lens shows, and marks
//   itself data-cursor="none" for the cursor ring.

const MIN_RATIO = 1.3;
const MIN_ZOOM = 1.6;
const MAX_ZOOM = 2.5;
const WIDE = "(min-width: 1440px)";

/** Masters already decoded once in this visit, so a second hover shows the lens at once. */
const decoded = new Set<string>();

interface Geometry {
  /** The lens radius: 100px, or 120px from 1440px wide. */
  r: number;
  zoom: number;
  /** The magnified image's size. */
  w: number;
  h: number;
}

interface LoupeProps {
  photo: Photo;
  /** A click on the photo (the zoom gallery). */
  onOpen(): void;
  className?: string;
  children: ReactNode;
}

export function Loupe({ photo, onOpen, className, children }: LoupeProps) {
  const calm = useCalmMotion();
  const { overlayOpen } = useUi();
  const area = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLDivElement | null>(null);
  const lensImage = useRef<HTMLImageElement | null>(null);
  const [geo, setGeo] = useState<Geometry | null>(null);
  const geoRef = useRef<Geometry | null>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  /** The last lens position and image offset, applied again when the lens mounts after the first move. */
  const at = useRef({ lens: "", image: "" });
  /** Set while the pointer is over a photo with nothing to magnify, until it leaves. */
  const skip = useRef(false);
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  const ready = decoded.has(photo.src);

  const hide = useCallback(() => {
    geoRef.current = null;
    pointer.current = null;
    setGeo(null);
  }, []);

  /** Places the lens for a pointer at (x, y) in the viewport over a photo at `rect`. False when the pointer is off the photo. */
  const place = useCallback(
    (x: number, y: number, rect: DOMRect): boolean => {
      const g = geoRef.current;
      if (!g) return false;
      const px = x - rect.left;
      const py = y - rect.top;
      if (px < 0 || py < 0 || px > rect.width || py > rect.height) return false;
      at.current = {
        lens: `translate(${x - g.r}px, ${y - g.r}px)`,
        image: `translate(${-(px * g.zoom - g.r)}px, ${-(py * g.zoom - g.r)}px)`,
      };
      if (lens.current) lens.current.style.transform = at.current.lens;
      if (lensImage.current) lensImage.current.style.transform = at.current.image;
      return true;
    },
    [],
  );

  const activate = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch" || skip.current || overlayOpen || !matchesNow(LAPTOP) || !matchesNow(FINE)) return;
    const el = area.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = photo.width / rect.width;
    if (!(ratio >= MIN_RATIO)) {
      skip.current = true;
      return;
    }
    const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, ratio));
    const g: Geometry = { r: matchesNow(WIDE) ? 120 : 100, zoom, w: rect.width * zoom, h: rect.height * zoom };
    geoRef.current = g;
    pointer.current = { x: e.clientX, y: e.clientY };
    place(e.clientX, e.clientY, rect);
    setGeo(g);
    if (!decoded.has(photo.src)) {
      // The lens shows once the master has decoded, so it never opens on an empty disc.
      const src = photo.src;
      const img = new Image();
      img.src = src;
      img.decode().then(
        () => {
          decoded.add(src);
          rerender();
        },
        () => undefined,
      );
    }
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!geoRef.current) {
      // The page may have mounted under a resting pointer, with no pointerenter.
      activate(e);
      return;
    }
    pointer.current = { x: e.clientX, y: e.clientY };
    const el = area.current;
    if (el) place(e.clientX, e.clientY, el.getBoundingClientRect());
  };

  // An overlay (the zoom gallery) takes over the screen.
  useEffect(() => {
    if (overlayOpen) hide();
  }, [overlayOpen, hide]);

  // A thumbnail swaps the photo: start again on the next move.
  useEffect(() => {
    skip.current = false;
    hide();
  }, [photo.src, hide]);

  // While the lens shows, follow the photo when it moves under a still pointer.
  useEffect(() => {
    if (!geo) return undefined;
    let left = Number.NaN;
    let top = Number.NaN;
    const follow = () => {
      const el = area.current;
      const p = pointer.current;
      if (!el || !p) return;
      const rect = el.getBoundingClientRect();
      if (rect.left === left && rect.top === top) return;
      left = rect.left;
      top = rect.top;
      if (!place(p.x, p.y, rect)) hide();
    };
    frame.postRender(follow, true);
    return () => cancelFrame(follow);
  }, [geo, place, hide]);

  const showing = geo !== null && ready;
  const root = typeof document === "undefined" ? null : document.getElementById("overlay-root");
  const fade = { duration: 0.16, ease: ease.out };

  return (
    <>
      <div
        ref={area}
        className={cx("loupe-area", className)}
        data-loupe={showing || undefined}
        data-cursor={showing ? "none" : undefined}
        onPointerEnter={activate}
        onPointerMove={onPointerMove}
        onPointerLeave={() => {
          skip.current = false;
          hide();
        }}
        onClick={() => {
          hide();
          onOpen();
        }}
      >
        {children}
      </div>
      {root &&
        createPortal(
          <AnimatePresence>
            {showing && geo && (
              <m.div
                key="lens"
                ref={(el: HTMLDivElement | null) => {
                  lens.current = el;
                  if (el) el.style.transform = at.current.lens;
                }}
                aria-hidden="true"
                className="loupe-lens"
                style={{ width: geo.r * 2, height: geo.r * 2 }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={fade}
              >
                <m.span
                  className="loupe-lens-body"
                  initial={calm ? false : { scale: 0.85 }}
                  animate={{ scale: 1 }}
                  exit={calm ? undefined : { scale: 0.85 }}
                  transition={fade}
                >
                  <img
                    ref={(el) => {
                      lensImage.current = el;
                      if (el) el.style.transform = at.current.image;
                    }}
                    src={photo.src}
                    alt=""
                    draggable={false}
                    className="loupe-image"
                    style={{ width: geo.w, height: geo.h }}
                  />
                  <span className="loupe-shine" />
                  <svg className="loupe-ring" viewBox="0 0 100 100" fill="none" focusable="false">
                    <circle cx="50" cy="50" r="49.4" stroke={`url(#${GOLD_GRADIENT_ID})`} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
                  </svg>
                </m.span>
              </m.div>
            )}
          </AnimatePresence>,
          root,
        )}
    </>
  );
}
