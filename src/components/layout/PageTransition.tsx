import { useEffect, type ReactNode } from "react";
import { AnimatePresence, m, type Variants } from "framer-motion";
import { useLocation, type Location } from "react-router";
import { handoff } from "../../lib/handoff";
import { ease, useCalmMotion } from "../../lib/motion";
import { pageTransition } from "./route-events";

// The page fade (design 7.2 moment 7). Only one <main> exists at a time (mode="wait"): the old
// page fades out in 140ms, then the new one rises 14px and fades in over 320ms. Each <main> renders
// the routes for its own location, so the exiting page keeps showing itself instead of switching
// to the new route's content. Calm mode fades only, 120ms. The first page doesn't animate.
// While a card-to-page handoff is pending the new page fades in without rising, so its main photo
// is already where the flying clone lands (src/lib/handoff.ts).

const full: Variants = {
  enter: { opacity: 0, y: 14 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.32, ease: ease.out } },
  exit: { opacity: 0, transition: { duration: 0.14, ease: ease.in } },
};

const still: Variants = {
  enter: { opacity: 0, y: 0 },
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
  // Navigating anywhere but the piece a card is flying to clears its handoff.
  useEffect(() => handoff.navigated(location.pathname), [location.pathname]);
  // Read while rendering the entering <main>: Framer writes its `initial` state on the first render.
  const variants = calm ? calmVariants : handoff.pending() ? still : full;
  return (
    <AnimatePresence mode="wait" initial={false} onExitComplete={pageTransition.exited}>
      <m.main key={location.pathname} id="main" tabIndex={-1} className="page-main" variants={variants} initial="enter" animate="shown" exit="exit">
        {children(location)}
      </m.main>
    </AnimatePresence>
  );
}
