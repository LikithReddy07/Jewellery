import { lazy, Suspense, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { animateSingleValue, useMotionValue, type AnimationPlaybackControls } from "framer-motion";
import { copy, fill } from "../../lib/copy";
import { springs, useCalmMotion } from "../../lib/motion";
import { LAPTOP, useMediaQuery } from "../../lib/useMediaQuery";
import { useBag } from "../../state/bag-context";
import { BAG_OVERLAY, useUi } from "../../state/ui-context";
import { ArchRow } from "../motifs/ArchRow";
import { IconButton } from "../ui/IconButton";
import { IconClose } from "../ui/icons";
import { Sheet } from "../ui/Sheet";
import { Skeleton } from "../ui/Skeleton";
import { EMPTY_BOOKING_VALUES } from "./booking-values";

// The bag drawer (design 1.10 Bag drawer, 6.9): a 440px ivory panel from the right on laptops, a
// 92dvh bottom sheet with a grab handle on phones and tablets. A base overlay: Esc, the scrim, the
// close button and Back close it, and focus returns to the button that opened it.
// - This shell is in the entry chunk: the sandal header with "Your bag ({n})", the handle and the
//   footer slot. The body (items, estimate, form, actions) is its own chunk, fetched when the
//   browser is idle after the first load, so the first open is instant (6.9 Prefetch).
// - The form's own values (name, area, note, handover) are held here, in memory, so closing and
//   reopening the drawer keeps them. They are never stored (booking-values.ts).
// - Drag to dismiss (7.2 moment 9): pointer events on the handle only. The sheet follows the drag
//   downwards through the CSS `translate` property, apart from Framer's own transform, so the two
//   never fight; past 120px, or flicked faster than 0.5 px/ms, it closes, otherwise it springs back.

export const BAG_DRAWER_ID = "bag-drawer";
const DISMISS_PX = 120;
const DISMISS_SPEED = 0.5; // px per ms
const SAMPLE_MS = 100;

const loadBody = () => import("./BagDrawerBody");
const LazyBody = lazy(loadBody);

function useSheetDrag(onClose: () => void, calm: boolean) {
  const offset = useMotionValue(0);
  const panel = useRef<HTMLElement | null>(null);
  const drag = useRef<{ id: number; y0: number; samples: Array<[number, number]> } | null>(null);
  const spring = useRef<AnimationPlaybackControls | null>(null);

  useEffect(
    () =>
      offset.on("change", (v) => {
        if (panel.current) panel.current.style.translate = v > 0 ? `0 ${v}px` : "";
      }),
    [offset],
  );

  const end = (e: ReactPointerEvent<HTMLElement>, cancelled: boolean) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    drag.current = null;
    const dy = Math.max(0, e.clientY - d.y0);
    const [t0, y0] = d.samples[0];
    const dt = e.timeStamp - t0;
    const speed = dt > 0 ? (e.clientY - y0) / dt : 0;
    if (!cancelled && (dy > DISMISS_PX || speed > DISMISS_SPEED)) {
      // The exit slides on from where the drag left it.
      onClose();
      return;
    }
    if (calm) offset.set(0);
    else spring.current = animateSingleValue(offset, 0, springs.ui);
  };

  return {
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const sheet = e.currentTarget.closest<HTMLElement>(".overlay-panel");
      if (!sheet) return;
      spring.current?.stop();
      panel.current = sheet;
      offset.jump(0);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Rare; the gesture carries on without capture.
      }
      drag.current = { id: e.pointerId, y0: e.clientY, samples: [[e.timeStamp, e.clientY]] };
    },
    onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
      const d = drag.current;
      if (!d || e.pointerId !== d.id) return;
      offset.set(Math.max(0, e.clientY - d.y0));
      d.samples.push([e.timeStamp, e.clientY]);
      while (d.samples.length > 2 && e.timeStamp - d.samples[0][0] > SAMPLE_MS) d.samples.shift();
    },
    onPointerUp: (e: ReactPointerEvent<HTMLElement>) => end(e, false),
    onPointerCancel: (e: ReactPointerEvent<HTMLElement>) => end(e, true),
  };
}

/** While the body's chunk loads: the shape of two rows and the estimate. */
function DrawerSkeleton() {
  return (
    <div aria-hidden="true" className="bag-drawer-scroll">
      <div className="bag-drawer-col">
        <Skeleton className="mt-s5 h-3 w-36 rounded-pill" />
        {[0, 1].map((i) => (
          <div key={i} className="mt-s5 flex gap-s4">
            <Skeleton className="arch aspect-[4/5] w-[64px] shrink-0" />
            <div className="flex-1">
              <Skeleton className="h-5 w-3/4 rounded-pill" />
              <Skeleton className="mt-s3 h-3 w-16 rounded-pill" />
              <Skeleton className="mt-s3 h-4 w-1/2 rounded-pill" />
            </div>
          </div>
        ))}
        <Skeleton className="mt-s7 h-[220px] w-full rounded-card" />
      </div>
    </div>
  );
}

export function BagDrawer() {
  const bag = useBag();
  const { closeBag } = useUi();
  const laptop = useMediaQuery(LAPTOP);
  const calm = useCalmMotion();
  const [footer, setFooter] = useState<HTMLDivElement | null>(null);
  const [values, setValues] = useState(EMPTY_BOOKING_VALUES);
  const drag = useSheetDrag(closeBag, calm);
  const titleId = `${BAG_DRAWER_ID}-title`;

  // The body's chunk, once the first page is idle (design 6.9, 10.1).
  useEffect(() => {
    const run = () => {
      loadBody().catch(() => undefined);
    };
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(run, { timeout: 3000 });
      return () => window.cancelIdleCallback(id);
    }
    const t = window.setTimeout(run, 1200); // Safari has no requestIdleCallback
    return () => window.clearTimeout(t);
  }, []);

  return (
    <Sheet
      name={BAG_OVERLAY}
      side={laptop ? "right" : "bottom"}
      surface="ivory"
      labelledBy={titleId}
      duration={0.32}
      className="bag-drawer"
      footer={<div ref={setFooter} className="bag-drawer-footer" />}
    >
      <div id={BAG_DRAWER_ID} data-surface="light" className="bag-drawer-frame">
        <div className="bag-drawer-top">
          {!laptop && <div aria-hidden="true" className="bag-drawer-handle" {...drag} />}
          <div className="bag-drawer-head">
            <h2 id={titleId} className="t-heading text-ink">
              {bag.count > 0 ? fill(copy.bag.titleCount, { n: bag.count }) : copy.bag.title}
            </h2>
            <IconButton tone="light" label={copy.bag.close} className="-mr-s2" onClick={closeBag}>
              <IconClose size={24} />
            </IconButton>
          </div>
          <ArchRow surface="ivory" className="absolute inset-x-0 bottom-0" />
        </div>
        <Suspense fallback={<DrawerSkeleton />}>
          <LazyBody footer={footer} values={values} setValues={setValues} />
        </Suspense>
      </div>
    </Sheet>
  );
}
