import type { CSSProperties, ReactNode, RefObject } from "react";
import { cx } from "../../lib/cx";
import { ease, useCalmMotion } from "../../lib/motion";
import type { OverlayKind } from "../../state/ui-context";
import { OverlayFrame, type OverlayMotion } from "./OverlayFrame";

// Dialogs (design 3.4, 6.7, 6.8, 7.2 moment 5): a centred panel (the copy-message dialog), the
// whole screen (the zoom gallery), or a small popover anchored to the button that opened it (the
// laptop share fallback). Centred and full dialogs open with opacity and a 0.96 → 1 scale over
// 200ms; the popover rises 6px with its fade (7.3 popovers). Calm mode fades.

type Variant = "center" | "full" | "popover";

function motionFor(variant: Variant, calm: boolean): OverlayMotion {
  if (calm) return { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.16 } };
  if (variant === "popover") {
    return { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, transition: { duration: 0.14 } }, transition: { duration: 0.18, ease: ease.out } };
  }
  return {
    initial: { opacity: 0, scale: 0.96 },
    animate: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: 0.96, transition: { duration: 0.16, ease: ease.in } },
    transition: { duration: 0.2, ease: ease.out },
  };
}

const POPOVER_W = 288;
const POPOVER_GAP = 10;
const EDGE = 12;

/** Above the anchor when there is room, else below; right-aligned to it and kept on screen. */
function popoverPlacement(anchor: DOMRect | null): CSSProperties | undefined {
  if (!anchor) return undefined;
  const right = Math.max(EDGE, Math.min(window.innerWidth - anchor.right, window.innerWidth - POPOVER_W - EDGE));
  if (anchor.top > 220) return { right, bottom: window.innerHeight - anchor.top + POPOVER_GAP, width: POPOVER_W };
  return { right, top: anchor.bottom + POPOVER_GAP, width: POPOVER_W };
}

interface DialogProps {
  name: string;
  kind?: OverlayKind;
  variant?: Variant;
  surface?: "noir" | "ivory";
  label?: string;
  labelledBy?: string;
  initialFocus?: RefObject<HTMLElement | null>;
  /** The popover's button, measured when it opened. */
  anchor?: DOMRect | null;
  className?: string;
  footer?: ReactNode;
  children: ReactNode;
}

const VARIANT_CLASS: Record<Variant, string> = { center: "dialog-center", full: "dialog-full", popover: "dialog-popover" };

export function Dialog({ name, kind = "child", variant = "center", surface = "ivory", label, labelledBy, initialFocus, anchor = null, className, footer, children }: DialogProps) {
  const calm = useCalmMotion();
  return (
    <OverlayFrame
      name={name}
      kind={kind}
      label={label}
      labelledBy={labelledBy}
      initialFocus={initialFocus}
      scrim={variant !== "full"}
      scrimClassName={variant === "popover" ? "overlay-scrim-clear" : undefined}
      panelClassName={cx("dialog", VARIANT_CLASS[variant], surface === "noir" ? "surface-noir" : "surface-ivory", className)}
      panelStyle={variant === "popover" ? popoverPlacement(anchor) : undefined}
      panelMotion={motionFor(variant, calm)}
      footer={footer}
    >
      {children}
    </OverlayFrame>
  );
}
