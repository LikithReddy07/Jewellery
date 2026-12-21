import { useContext, type ReactNode } from "react";
import { m } from "framer-motion";
import { cx } from "../../lib/cx";
import { MagneticLabelContext, useMagnetic } from "./useMagnetic";

// The wrapper that makes a primary CTA magnetic (design 7.2 moment 8). The lean is on this wrapper,
// so the button keeps its own transform for the pressed scale; the label's extra lean is an inner
// layer inside .btn-label (MagneticLabel), so the hover lift on .btn-label still applies.

export function Magnetic({ children, className }: { children: ReactNode; className?: string }) {
  const magnet = useMagnetic();
  return (
    <m.span className={cx("magnetic", className)} style={magnet.style} {...(magnet.enabled ? magnet.handlers : {})}>
      <MagneticLabelContext.Provider value={magnet.enabled ? magnet.label : null}>{children}</MagneticLabelContext.Provider>
    </m.span>
  );
}

/** A button label's content; inside an active Magnetic it leans an extra half of the button's lean. */
export function MagneticLabel({ children }: { children: ReactNode }) {
  const label = useContext(MagneticLabelContext);
  if (!label) return <>{children}</>;
  return (
    <m.span className="magnetic-label" style={{ x: label.x, y: label.y }}>
      {children}
    </m.span>
  );
}
