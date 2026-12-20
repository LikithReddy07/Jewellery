import type { ReactNode } from "react";
import { AnimatePresence, m, type Variants } from "framer-motion";
import { useLocation, type Location } from "react-router";
import { ease, useCalmMotion } from "../../lib/motion";
import { pageTransition } from "./route-events";

// The page fade (design 7.2 moment 7). Only one <main> exists at a time (mode="wait"): the old
// page fades out in 140ms, then the new one rises 14px and fades in over 320ms. Each <main> renders
// the routes for its own location, so the exiting page keeps showing itself instead of switching
// to the new route's content. Calm mode fades only, 120ms. The first page doesn't animate.

const full: Variants = {
  enter: { opacity: 0, y: 14 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.32, ease: ease.out } },
  exit: { opacity: 0, transition: { duration: 0.14, ease: ease.in } },
};

const calmVariants: Variants = {
  enter: { opacity: 0 },
  shown: { opacity: 1, transition: { duration: 0.12 } },
  exit: { opacity: 0, transition: { duration: 0.12 } },
};

export function PageTransition({ children }: { children: (location: Location) => ReactNode }) {
  const location = useLocation();
  const calm = useCalmMotion();
  return (
    <AnimatePresence mode="wait" initial={false} onExitComplete={pageTransition.exited}>
      <m.main
        key={location.pathname}
        id="main"
        tabIndex={-1}
        className="page-main"
        variants={calm ? calmVariants : full}
        initial="enter"
        animate="shown"
        exit="exit"
      >
        {children(location)}
      </m.main>
    </AnimatePresence>
  );
}
