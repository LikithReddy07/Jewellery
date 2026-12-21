import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { animateSingleValue, m, useMotionValue, type AnimationPlaybackControls, type MotionValue } from "framer-motion";
import type { Photo, Piece } from "../../config/content.types";
import { copy, fill } from "../../lib/copy";
import { springs, useCalmMotion } from "../../lib/motion";
import { FINE, useMediaQuery } from "../../lib/useMediaQuery";
import { useUi } from "../../state/ui-context";
import { Dialog } from "../ui/Dialog";
import { IconButton } from "../ui/IconButton";
import { IconChevronLeft, IconChevronRight, IconClose, IconZoomIn, IconZoomOut } from "../ui/icons";

// The zoom gallery (design 7.2 moment 5), its own lazy chunk: a full-screen Dialog on noir at 98%
// with "{i} / {n}" and a close button, and the 1200w masters in a native scroll-snap row.
// - At scale 1 a slide is touch-action: pan-x, so swiping between photos stays native. Zoomed, it
//   is touch-action: none and one finger (or the mouse) pans, clamped so the photo's edges never
//   come inside the screen.
// - Two fingers pinch: scale = s0 × d / d0 within [1, 4], with the point between the fingers kept
//   under them. Two taps within 300ms and 24px toggle 1 ↔ 2.5 at the tap.
// - On release the scale and position settle on springs.ui; calm mode jumps. The spring runs
//   through animateSingleValue(), the function Framer's animate(motionValue, …) calls for a single
//   value: configs/vite.config.ts puts every framer-motion module in the shared motion chunk, and
//   importing animate() itself would add its sequence and element code there (+4.2 KB gzip for
//   every page, measured), where the design wants it kept to this lazy chunk.
// - Keys: ←/→ change photo, + and - zoom, 0 resets, Esc closes (the overlay stack). Fine pointers
//   also get zoom buttons, and Previous and Next when there is more than one photo.
// - It is a base overlay on the stack, so Back closes it and focus returns to the opener.

const MIN_SCALE = 1;
const MAX_SCALE = 4;
const DOUBLE_TAP_SCALE = 2.5;
const KEY_STEP = 1.6;
const TAP_MS = 300;
const TAP_PX = 24;
const MOVE_PX = 10;
/** Below this the photo counts as unzoomed. */
const ZOOMED = 1.001;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

interface Fit {
  w: number;
  h: number;
  /** The contained photo's box inside the slide: its size and its offset from the slide's corner. */
  fw: number;
  fh: number;
  ox: number;
  oy: number;
}

/** object-fit: contain, worked out, for a slide of w × h and a photo of `aspect` (width over height). */
function fitIn(w: number, h: number, aspect: number): Fit {
  if (w / h > aspect) {
    const fw = h * aspect;
    return { w, h, fw, fh: h, ox: (w - fw) / 2, oy: 0 };
  }
  const fh = w / aspect;
  return { w, h, fw: w, fh, ox: 0, oy: (h - fh) / 2 };
}

/**
 * The translate on one axis for scale `s`, with transform-origin 0 0. While the scaled photo is
 * larger than the slide, its edges may not come inside the slide; while smaller, it is centred.
 */
function clampAxis(t: number, s: number, size: number, fitSize: number, offset: number): number {
  const scaled = s * fitSize;
  if (scaled <= size) return (size - scaled) / 2 - s * offset;
  return clamp(t, size - s * (offset + fitSize), -s * offset);
}

interface SlideHandle {
  /** Zooms around the slide's centre (the keys and the buttons). */
  zoomBy(factor: number): void;
  reset(animated: boolean): void;
}

interface SlideProps {
  photo: Photo;
  calm: boolean;
  onZoomedChange(zoomed: boolean): void;
}

const ZoomSlide = forwardRef<SlideHandle, SlideProps>(function ZoomSlide({ photo, calm, onZoomedChange }, ref) {
  const box = useRef<HTMLDivElement>(null);
  const s = useMotionValue(1);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const running = useRef<AnimationPlaybackControls[]>([]);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ d0: number; s0: number; cx: number; cy: number } | null>(null);
  const pan = useRef<{ id: number; px: number; py: number; x0: number; y0: number } | null>(null);
  const press = useRef<{ x: number; y: number; t: number; moved: boolean } | null>(null);
  const lastTap = useRef<{ x: number; y: number; t: number } | null>(null);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => s.on("change", (v) => setZoomed(v > ZOOMED)), [s]);
  useEffect(() => onZoomedChange(zoomed), [zoomed, onZoomedChange]);

  const stop = () => {
    for (const a of running.current) a.stop();
    running.current = [];
  };
  const to = useCallback(
    (mv: MotionValue<number>, v: number) => {
      if (calm) mv.set(v);
      else running.current.push(animateSingleValue(mv, v, springs.ui));
    },
    [calm],
  );
  const fit = (): Fit | null => {
    const el = box.current;
    if (!el) return null;
    return fitIn(el.clientWidth, el.clientHeight, photo.width / photo.height);
  };
  const local = (e: ReactPointerEvent) => {
    const r = box.current?.getBoundingClientRect();
    return { x: e.clientX - (r?.left ?? 0), y: e.clientY - (r?.top ?? 0) };
  };

  /** Animates to scale `ns`, keeping the photo point under (px, py) where it is, within the edges. */
  const zoomTo = (ns: number, px: number, py: number) => {
    const f = fit();
    if (!f) return;
    const s0 = s.get();
    const cx = (px - x.get()) / s0;
    const cy = (py - y.get()) / s0;
    stop();
    to(s, ns);
    to(x, clampAxis(px - ns * cx, ns, f.w, f.fw, f.ox));
    to(y, clampAxis(py - ns * cy, ns, f.h, f.fh, f.oy));
  };

  const reset = useCallback(
    (animated: boolean) => {
      for (const a of running.current) a.stop();
      running.current = [];
      if (animated) {
        to(s, 1);
        to(x, 0);
        to(y, 0);
      } else {
        s.set(1);
        x.set(0);
        y.set(0);
      }
    },
    [s, x, y, to],
  );

  /** After a gesture: back to 1 when barely zoomed, else into the edges. */
  const settle = () => {
    const f = fit();
    const sc = s.get();
    if (!f || sc <= 1.01) {
      reset(true);
      return;
    }
    to(x, clampAxis(x.get(), sc, f.w, f.fw, f.ox));
    to(y, clampAxis(y.get(), sc, f.h, f.fh, f.oy));
  };

  useImperativeHandle(ref, () => ({
    zoomBy(factor: number) {
      const f = fit();
      if (!f) return;
      const ns = clamp(s.get() * factor, MIN_SCALE, MAX_SCALE);
      if (ns <= ZOOMED) reset(true);
      else zoomTo(ns, f.w / 2, f.h / 2);
    },
    reset,
  }));

  const startPan = (id: number, p: { x: number; y: number }) => {
    pan.current = s.get() > ZOOMED ? { id, px: p.x, py: p.y, x0: x.get(), y0: y.get() } : null;
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    if (e.pointerType !== "touch") {
      try {
        box.current?.setPointerCapture(e.pointerId);
      } catch {
        // An element that isn't connected can't capture; the gesture still works inside it.
      }
    }
    stop();
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const s0 = s.get();
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      pinch.current = { d0: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), s0, cx: (mx - x.get()) / s0, cy: (my - y.get()) / s0 };
      pan.current = null;
      press.current = null;
    } else if (pointers.current.size === 1) {
      press.current = { ...p, t: e.timeStamp, moved: false };
      startPan(e.pointerId, p);
    }
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    const pr = press.current;
    if (pr && Math.hypot(p.x - pr.x, p.y - pr.y) > MOVE_PX) pr.moved = true;
    const pc = pinch.current;
    if (pc && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      const ns = clamp((pc.s0 * Math.hypot(a.x - b.x, a.y - b.y)) / pc.d0, MIN_SCALE, MAX_SCALE);
      s.set(ns);
      x.set((a.x + b.x) / 2 - ns * pc.cx);
      y.set((a.y + b.y) / 2 - ns * pc.cy);
      return;
    }
    const pn = pan.current;
    if (pn && pn.id === e.pointerId) {
      const f = fit();
      if (!f) return;
      const sc = s.get();
      x.set(clampAxis(pn.x0 + p.x - pn.px, sc, f.w, f.fw, f.ox));
      y.set(clampAxis(pn.y0 + p.y - pn.py, sc, f.h, f.fh, f.oy));
    }
  };

  const end = (e: ReactPointerEvent<HTMLDivElement>, cancelled: boolean) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.delete(e.pointerId);
    if (pinch.current) {
      if (pointers.current.size < 2) {
        pinch.current = null;
        const rest = [...pointers.current.entries()][0];
        // The finger still down pans from where it is.
        if (rest) startPan(rest[0], rest[1]);
        else settle();
      }
      return;
    }
    if (pan.current?.id === e.pointerId) pan.current = null;
    if (pointers.current.size > 0) return;
    const pr = press.current;
    press.current = null;
    if (!cancelled && pr && !pr.moved && e.timeStamp - pr.t < TAP_MS) {
      const last = lastTap.current;
      if (last && e.timeStamp - last.t < TAP_MS && Math.hypot(pr.x - last.x, pr.y - last.y) < TAP_PX) {
        lastTap.current = null;
        if (s.get() > ZOOMED) reset(true);
        else zoomTo(DOUBLE_TAP_SCALE, pr.x, pr.y);
        return;
      }
      lastTap.current = { x: pr.x, y: pr.y, t: e.timeStamp };
    }
    settle();
  };

  return (
    <div
      ref={box}
      className="zoom-slide"
      data-zoomed={zoomed || undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(e) => end(e, false)}
      onPointerCancel={(e) => end(e, true)}
    >
      <m.img
        src={photo.src}
        alt={photo.alt}
        width={photo.width}
        height={photo.height}
        draggable={false}
        className="zoom-image"
        style={{ x, y, scale: s, originX: 0, originY: 0 }}
      />
    </div>
  );
});

interface ZoomGalleryProps {
  /** The overlay's name on the stack. PiecePage owns it, so this chunk needs no static import. */
  name: string;
  piece: Piece;
  /** The photo it opens at. */
  start: number;
}

export default function ZoomGallery({ name, piece, start }: ZoomGalleryProps) {
  const { isOpen, isTop, closeOverlay } = useUi();
  const open = isOpen(name);
  const live = isTop(name);
  const calm = useCalmMotion();
  const fine = useMediaQuery(FINE);
  const photos = piece.photos;
  const n = photos.length;
  const row = useRef<HTMLDivElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const slides = useRef<Array<SlideHandle | null>>([]);
  const [index, setIndex] = useState(start);
  const indexRef = useRef(start);
  const [zoomed, setZoomed] = useState(false);

  // Each opening starts at the photo it was opened from.
  useLayoutEffect(() => {
    if (!open) return;
    indexRef.current = start;
    setIndex(start);
    setZoomed(false);
    const el = row.current;
    if (el) el.scrollLeft = start * el.clientWidth;
  }, [open, start]);

  const onScroll = () => {
    const el = row.current;
    if (!el || el.clientWidth === 0) return;
    const k = clamp(Math.round(el.scrollLeft / el.clientWidth), 0, n - 1);
    if (k === indexRef.current) return;
    slides.current[indexRef.current]?.reset(false);
    indexRef.current = k;
    setIndex(k);
  };

  const go = useCallback(
    (k: number) => {
      const el = row.current;
      const target = clamp(k, 0, n - 1);
      if (!el || target === indexRef.current) return;
      slides.current[indexRef.current]?.reset(false);
      el.scrollTo({ left: target * el.clientWidth, behavior: calm ? "auto" : "smooth" });
    },
    [n, calm],
  );

  // The keys work wherever focus is inside the gallery. Esc belongs to the overlay stack.
  useEffect(() => {
    if (!open || !live) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const slide = slides.current[indexRef.current];
      switch (e.key) {
        case "ArrowLeft":
          go(indexRef.current - 1);
          break;
        case "ArrowRight":
          go(indexRef.current + 1);
          break;
        case "+":
        case "=":
          slide?.zoomBy(KEY_STEP);
          break;
        case "-":
        case "_":
          slide?.zoomBy(1 / KEY_STEP);
          break;
        case "0":
          slide?.reset(true);
          break;
        default:
          return;
      }
      e.preventDefault();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, live, go]);

  const onZoomedChange = useCallback((z: boolean) => setZoomed(z), []);

  return (
    <Dialog
      name={name}
      kind="base"
      variant="full"
      surface="noir"
      label={fill(copy.gallery.label, { name: piece.name })}
      initialFocus={close}
      className="zoom-gallery"
    >
      <div data-surface="dark" className="zoom-topbar">
        <p className="t-label text-cream-2" aria-live="polite">
          {fill(copy.gallery.position, { i: index + 1, n })}
        </p>
        <div className="flex items-center gap-s1">
          {fine && (
            <>
              <IconButton label={copy.gallery.zoomOut} onClick={() => slides.current[indexRef.current]?.zoomBy(1 / KEY_STEP)}>
                <IconZoomOut size={22} />
              </IconButton>
              <IconButton label={copy.gallery.zoomIn} onClick={() => slides.current[indexRef.current]?.zoomBy(KEY_STEP)}>
                <IconZoomIn size={22} />
              </IconButton>
            </>
          )}
          <IconButton ref={close} label={copy.gallery.close} onClick={() => closeOverlay(name)}>
            <IconClose size={24} />
          </IconButton>
        </div>
      </div>
      <div data-surface="dark" className="zoom-stage">
        <div ref={row} className="zoom-row" data-zoomed={zoomed || undefined} onScroll={onScroll}>
          {photos.map((p, i) => (
            <ZoomSlide
              key={p.src}
              ref={(handle) => {
                slides.current[i] = handle;
              }}
              photo={p}
              calm={calm}
              onZoomedChange={i === index ? onZoomedChange : noop}
            />
          ))}
        </div>
        {fine && n > 1 && (
          <>
            <IconButton tone="photo" label={copy.gallery.prev} className="zoom-nav zoom-nav-prev" disabled={index === 0} onClick={() => go(index - 1)}>
              <IconChevronLeft size={24} />
            </IconButton>
            <IconButton tone="photo" label={copy.gallery.next} className="zoom-nav zoom-nav-next" disabled={index === n - 1} onClick={() => go(index + 1)}>
              <IconChevronRight size={24} />
            </IconButton>
          </>
        )}
      </div>
    </Dialog>
  );
}

function noop(): void {
  // Slides other than the current one don't report their zoom.
}
