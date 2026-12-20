import type { ReactNode, RefObject } from "react";
import { cx } from "../../lib/cx";
import { ease, useCalmMotion } from "../../lib/motion";
import type { OverlayKind } from "../../state/ui-context";
import { OverlayFrame, type OverlayMotion } from "./OverlayFrame";

// Sheets (design 1.10, 7.3): the menu sheet fills the screen, the filter sheet and the phone bag
// rise from the bottom, the laptop bag slides in from the right. Calm mode fades only.

type Side = "full" | "bottom" | "right";

const SIDE_CLASS: Record<Side, string> = {
  full: "sheet-full",
  bottom: "sheet-bottom",
  right: "sheet-right",
};

function motionFor(side: Side, calm: boolean, duration: number): OverlayMotion {
  if (calm) return { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.16 } };
  const off = side === "right" ? { x: "100%" } : { y: "100%" };
  const on = side === "right" ? { x: 0 } : { y: 0 };
  return {
    initial: off,
    animate: { ...on, transition: { duration, ease: ease.out } },
    exit: { ...off, transition: { duration: duration * 0.75, ease: ease.inOut } },
    transition: { duration, ease: ease.out },
  };
}

interface SheetProps {
  name: string;
  kind?: OverlayKind;
  side?: Side;
  surface?: "noir" | "ivory";
  label?: string;
  labelledBy?: string;
  initialFocus?: RefObject<HTMLElement | null>;
  /** Seconds for the slide in: 0.3 for the menu and filter sheets, 0.32 for the bag (design 7.3). */
  duration?: number;
  className?: string;
  footer?: ReactNode;
  children: ReactNode;
}

export function Sheet({ name, kind = "base", side = "bottom", surface = "ivory", label, labelledBy, initialFocus, duration = 0.3, className, footer, children }: SheetProps) {
  const calm = useCalmMotion();
  return (
    <OverlayFrame
      name={name}
      kind={kind}
      label={label}
      labelledBy={labelledBy}
      initialFocus={initialFocus}
      scrim={side !== "full"}
      panelClassName={cx("sheet", SIDE_CLASS[side], surface === "noir" ? "surface-noir" : "surface-ivory", className)}
      panelMotion={motionFor(side, calm, duration)}
      footer={footer}
    >
      {children}
    </OverlayFrame>
  );
}
