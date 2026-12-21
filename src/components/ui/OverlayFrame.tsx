import { useLayoutEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, m, type TargetAndTransition, type Transition } from "framer-motion";
import { cx } from "../../lib/cx";
import { useFocusTrap } from "../../lib/useFocusTrap";
import { OverlayContext, useUi, type OverlayKind } from "../../state/ui-context";

// What Dialog and Sheet share (design 3.4, 10.2, review finding 13). Both render through a portal
// into #overlay-root, outside #root, so the inert that the stack puts on #root never reaches them,
// and no transformed page ancestor can offset their fixed layers. The frame registers its panel
// and toast slot with the stack, traps focus while it is the top overlay, and closes on a scrim
// click. Esc and Back are handled once, by the stack.

export interface OverlayMotion {
  initial: TargetAndTransition;
  animate: TargetAndTransition;
  exit: TargetAndTransition;
  transition: Transition;
}

interface OverlayFrameProps {
  name: string;
  kind: OverlayKind;
  /** The accessible name, or the id of a visible title through `labelledBy`. */
  label?: string;
  labelledBy?: string;
  initialFocus?: RefObject<HTMLElement | null>;
  panelClassName: string;
  /** Placement worked out at open time (a popover anchored to its button), set through CSSOM. */
  panelStyle?: CSSProperties;
  panelMotion: OverlayMotion;
  /** The scrim under the panel. Full-screen panels cover it anyway. */
  scrim?: boolean;
  /** A clear scrim still catches the outside click, for popovers. */
  scrimClassName?: string;
  /** Content after the toast slot (an action footer). */
  footer?: ReactNode;
  children: ReactNode;
}

const SCRIM_MOTION = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.24 } } as const;

export function OverlayFrame({
  name,
  kind,
  label,
  labelledBy,
  initialFocus,
  panelClassName,
  panelStyle,
  panelMotion,
  scrim = true,
  scrimClassName,
  footer,
  children,
}: OverlayFrameProps) {
  const { isOpen, isTop, registerOverlay, closeOverlay } = useUi();
  const open = isOpen(name);
  const live = isTop(name);
  const panel = useRef<HTMLDivElement>(null);
  const toastSlot = useRef<HTMLDivElement>(null);

  useFocusTrap(panel, open && live, { initialFocus });

  useLayoutEffect(() => {
    if (!open) return undefined;
    registerOverlay(name, { panel: panel.current, toastSlot: toastSlot.current });
    return () => registerOverlay(name, null);
  }, [open, name, registerOverlay]);

  const root = typeof document === "undefined" ? null : document.getElementById("overlay-root");
  if (!root) return null;

  return createPortal(
    <AnimatePresence>
      {open && [
        scrim && (
          <m.div
            key="scrim"
            aria-hidden="true"
            data-overlay-kind={kind}
            className={cx("overlay-scrim", scrimClassName)}
            onClick={() => closeOverlay(name)}
            {...SCRIM_MOTION}
          />
        ),
        <m.div
          key="panel"
          ref={panel}
          role="dialog"
          aria-modal="true"
          aria-label={labelledBy ? undefined : label}
          aria-labelledby={labelledBy}
          tabIndex={-1}
          data-overlay-kind={kind}
          className={cx("overlay-panel", panelClassName)}
          style={panelStyle}
          {...panelMotion}
        >
          <OverlayContext.Provider value={name}>
            {children}
            <div ref={toastSlot} className="overlay-toast-slot" />
            {footer}
          </OverlayContext.Provider>
        </m.div>,
      ]}
    </AnimatePresence>,
    root,
  );
}
