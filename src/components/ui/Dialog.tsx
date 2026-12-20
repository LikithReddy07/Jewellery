import type { ReactNode, RefObject } from "react";
import { cx } from "../../lib/cx";
import { ease, useCalmMotion } from "../../lib/motion";
import type { OverlayKind } from "../../state/ui-context";
import { OverlayFrame, type OverlayMotion } from "./OverlayFrame";

// Dialogs (design 3.4, 6.7, 7.2 moment 5): a centred panel (the copy-message dialog) or the whole
// screen (the zoom gallery). They open with opacity and a 0.96 → 1 scale over 200ms; calm mode fades.

function motionFor(calm: boolean): OverlayMotion {
  if (calm) return { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.16 } };
  return {
    initial: { opacity: 0, scale: 0.96 },
    animate: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: 0.96, transition: { duration: 0.16, ease: ease.in } },
    transition: { duration: 0.2, ease: ease.out },
  };
}

interface DialogProps {
  name: string;
  kind?: OverlayKind;
  variant?: "center" | "full";
  surface?: "noir" | "ivory";
  label?: string;
  labelledBy?: string;
  initialFocus?: RefObject<HTMLElement | null>;
  className?: string;
  footer?: ReactNode;
  children: ReactNode;
}

export function Dialog({ name, kind = "child", variant = "center", surface = "ivory", label, labelledBy, initialFocus, className, footer, children }: DialogProps) {
  const calm = useCalmMotion();
  return (
    <OverlayFrame
      name={name}
      kind={kind}
      label={label}
      labelledBy={labelledBy}
      initialFocus={initialFocus}
      scrim={variant === "center"}
      panelClassName={cx("dialog", variant === "full" ? "dialog-full" : "dialog-center", surface === "noir" ? "surface-noir" : "surface-ivory", className)}
      panelMotion={motionFor(calm)}
      footer={footer}
    >
      {children}
    </OverlayFrame>
  );
}
