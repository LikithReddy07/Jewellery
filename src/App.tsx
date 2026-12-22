import { lazy, Suspense, useLayoutEffect, useState, type ComponentType } from "react";
import { LazyMotion, MotionConfig, domAnimation } from "framer-motion";
import { BrowserRouter, Route, Routes, type Location } from "react-router";
import { AppShell } from "./components/layout/AppShell";
import { GoldDefs } from "./components/motifs/GoldDefs";
import { site } from "./config/catalog";
import { CalmMotionContext, usePrefersReducedMotion } from "./lib/motion";
import { PAGE_ROUTES, pageForPath, routeLoaders, type PageKey, type PageLoader } from "./lib/prefetch";
import { BagProvider } from "./state/BagProvider";
import type { PreviewParams } from "./state/preview-params";
import { SavedProvider } from "./state/SavedProvider";
import { UiProvider } from "./state/UiProvider";

// Every page is its own lazy chunk (design 3.2), loaded through the same functions the prefetches
// use (src/lib/prefetch.ts). Each route's HTML file modulepreloads its page's chunk
// (configs/plugins/pages.ts), so it arrives with the entry instead of after it.

/**
 * A page whose chunk has already loaded renders at once instead of suspending for a tick behind
 * the shell's skeleton. main.tsx waits up to a second for the first page's chunk before the first
 * render, so the first commit holds the page and its LCP photo; a later chunk shows the skeleton
 * until it arrives. The choice is made once per mount, so a chunk that finishes loading later
 * never swaps the component under a mounted page.
 */
function page(load: PageLoader): ComponentType {
  const Lazy = lazy(load);
  return function Page() {
    const [ready] = useState(() => load.loaded);
    if (!ready) return <Lazy />;
    const Loaded = ready.default;
    return <Loaded />;
  };
}

const pages = Object.fromEntries(Object.entries(routeLoaders).map(([key, load]) => [key, page(load)])) as Record<PageKey, ComponentType>;
const NotFound = pages.notFound;

// DEV-only panel (design 3.5). In production the expression is `null`, so no chunk is emitted.
const LazyDevPanel = import.meta.env.DEV ? lazy(() => import("./dev/DevPanel")) : null;

// "/jewellery/" from configs/site.json, through the catalog (design 3.2), with its trailing slash:
// React Router links the app's "/" to the basename as written, so "/jewellery" without the slash
// would give home links and history entries a URL that isn't the route's own.
const basename = site.base;

/**
 * The routes of design 2.1 for one location. PageTransition pins each page to its own. A slug the
 * catalogue doesn't have matches only the catch-all, so the not-found page renders without its
 * route's chunk, which 404.html doesn't preload (pageForPath).
 */
function routes(location: Location) {
  const known = pageForPath(location.pathname) !== "notFound";
  return (
    <Routes location={location}>
      {known &&
        PAGE_ROUTES.map(({ path, page }) => {
          const Page = pages[page];
          return <Route key={path} path={path} element={<Page />} />;
        })}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

interface AppProps {
  preview: PreviewParams | null;
}

function App({ preview }: AppProps) {
  const prefersReduced = usePrefersReducedMotion();
  const forced = preview?.motion ?? null;
  const calm = forced === "reduce" ? true : forced === "full" ? false : prefersReduced;

  // CSS loops (skeleton sheen, button sheen) follow the same calm switch as the components.
  useLayoutEffect(() => {
    document.documentElement.setAttribute("data-motion", calm ? "calm" : "full");
  }, [calm]);

  return (
    <MotionConfig reducedMotion={forced === "reduce" ? "always" : forced === "full" ? "never" : "user"}>
      {/* strict: only m.* components, so the full motion bundle can never sneak in. */}
      <LazyMotion features={domAnimation} strict>
        <CalmMotionContext.Provider value={calm}>
          <BrowserRouter basename={basename}>
            {/* UiProvider sits outside the stores (design 3.2 draws it inside), because both
                stores confirm changes with its toasts and live region. */}
            <UiProvider>
              <SavedProvider>
                <BagProvider>
                  <GoldDefs />
                  <AppShell
                    routes={routes}
                    dev={
                      LazyDevPanel && (
                        <Suspense fallback={null}>
                          <LazyDevPanel preview={preview} />
                        </Suspense>
                      )
                    }
                  />
                </BagProvider>
              </SavedProvider>
            </UiProvider>
          </BrowserRouter>
        </CalmMotionContext.Provider>
      </LazyMotion>
    </MotionConfig>
  );
}

export default App;
