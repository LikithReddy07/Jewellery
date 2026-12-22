import { lazy, Suspense, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Location } from "react-router";
import { pieceBySlug } from "../../config/catalog";
import { useCalmMotion } from "../../lib/motion";
import { matchPage, prefetchWhenIdle, type PageKey } from "../../lib/prefetch";
import { POINTER_FX, useMediaQuery } from "../../lib/useMediaQuery";
import { BagDrawer } from "../bag/BagDrawer";
import { FlyLayer } from "../bag/FlyLayer";
import { Toasts } from "../ui/Toasts";
import { BottomStack } from "./BottomStack";
import { DemoNotice } from "./DemoNotice";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { LiveRegion } from "./LiveRegion";
import { MobileMenu } from "./MobileMenu";
import { PageSkeleton, type SkeletonKind } from "./PageSkeleton";
import { PageTransition } from "./PageTransition";
import { RouteAnnouncer } from "./RouteAnnouncer";
import { RouteErrorBoundary } from "./RouteErrorBoundary";
import { ScrollManager } from "./ScrollManager";
import { ShellSlotsContext, type ShellSlots } from "./shell-context";
import { SkipLink } from "./SkipLink";
import { TrailingSlash } from "./TrailingSlash";

// The shell around every page (design 3.2, 1.10 Shell). It sits on surface-noir, so the notice,
// the header and a noir page top read as one continuous surface. The menu sheet, the bag drawer,
// the toasts, the fly layer and the live region portal into #overlay-root.

const SKELETON: Record<PageKey, SkeletonKind> = {
  home: "home",
  collections: "band",
  collection: "band",
  occasions: "band",
  occasion: "band",
  looks: "band",
  look: "band",
  piece: "piece",
  bag: "plain",
  saved: "plain",
  howItWorks: "band",
  faq: "plain",
  visit: "band",
  notFound: "band",
};

/** The skeleton of the page a path renders. A piece's has as many photos as the piece, as its gallery does. */
function RouteSkeleton({ pathname }: { pathname: string }) {
  const { page, slug } = matchPage(pathname);
  const piece = page === "piece" && slug !== undefined ? pieceBySlug(slug) : undefined;
  return <PageSkeleton kind={SKELETON[page]} photos={piece?.photos.length} />;
}

interface AppShellProps {
  /** The routes for one location; PageTransition pins each <main> to its own. */
  routes: (location: Location) => ReactNode;
  /** DEV-only overlays (the DEV pill), rendered last. */
  dev?: ReactNode;
}

// The cursor ring is its own chunk (design 3.2), fetched only where it can show.
const CursorRing = lazy(() => import("../cursor/CursorRing"));

/** The ring needs a laptop width, a fine pointer (review finding 26) and full motion (7.2 moment 8). */
function CursorRingGate() {
  const pointerFx = useMediaQuery(POINTER_FX);
  const calm = useCalmMotion();
  if (!pointerFx || calm) return null;
  return (
    <Suspense fallback={null}>
      <CursorRing />
    </Suspense>
  );
}

export function AppShell({ routes, dev }: AppShellProps) {
  const [actionSlot, setActionSlot] = useState<HTMLElement | null>(null);
  const [toastSlot, setToastSlot] = useState<HTMLElement | null>(null);
  const [bars, setBars] = useState(0);

  // --bar-h is 64px while a page action bar is mounted (design 1.7, review finding 4).
  useEffect(() => {
    if (bars > 0) document.documentElement.setAttribute("data-action-bar", "");
    else document.documentElement.removeAttribute("data-action-bar");
  }, [bars]);

  const registerBar = useCallback(() => {
    setBars((n) => n + 1);
    return () => setBars((n) => n - 1);
  }, []);
  const slots = useMemo<ShellSlots>(() => ({ actionSlot, toastSlot, registerBar }), [actionSlot, toastSlot, registerBar]);

  // Likely next pages, once the first one has loaded (design 10.1).
  useEffect(() => prefetchWhenIdle(["collection", "piece"]), []);

  return (
    <ShellSlotsContext.Provider value={slots}>
      <div className="app-shell surface-noir" data-surface="dark">
        <SkipLink />
        <DemoNotice />
        <Header />
        <ScrollManager />
        <RouteAnnouncer />
        <TrailingSlash />
        <PageTransition>
          {(location) => (
            <RouteErrorBoundary>
              <Suspense fallback={<RouteSkeleton pathname={location.pathname} />}>{routes(location)}</Suspense>
            </RouteErrorBoundary>
          )}
        </PageTransition>
        <Footer />
        <BottomStack actionSlotRef={setActionSlot} toastSlotRef={setToastSlot} />
      </div>
      <MobileMenu />
      <BagDrawer />
      <Toasts />
      <FlyLayer />
      <CursorRingGate />
      <LiveRegion />
      {dev}
    </ShellSlotsContext.Provider>
  );
}
