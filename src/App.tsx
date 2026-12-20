import { lazy, Suspense } from "react";
import { LazyMotion, MotionConfig, domAnimation } from "framer-motion";
import { BrowserRouter, Route, Routes } from "react-router";
import { site } from "./config/catalog";
import { CalmMotionContext, usePrefersReducedMotion } from "./lib/motion";
import type { PreviewParams } from "./state/preview-params";

// Every page is its own lazy chunk (design 3.2). Each route's HTML file modulepreloads its page's
// chunk (configs/plugins/pages.ts), so it arrives with the entry instead of after it.
const HomePage = lazy(() => import("./pages/HomePage"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));

// DEV-only panel (design 3.5). In production the expression is `null`, so no chunk is emitted.
const LazyDevPanel = import.meta.env.DEV ? lazy(() => import("./dev/DevPanel")) : null;

// "/jewellery/" from configs/site.json, through the catalog (design 3.2). The router wants it
// without the trailing slash, and "/" for a root base (a custom domain).
const basename = site.base.replace(/\/+$/, "") || "/";

interface AppProps {
  preview: PreviewParams | null;
}

function App({ preview }: AppProps) {
  const prefersReduced = usePrefersReducedMotion();
  const forced = preview?.motion ?? null;
  const calm = forced === "reduce" ? true : forced === "full" ? false : prefersReduced;

  return (
    <MotionConfig reducedMotion={forced === "reduce" ? "always" : forced === "full" ? "never" : "user"}>
      {/* strict: only m.* components, so the full motion bundle can never sneak in. */}
      <LazyMotion features={domAnimation} strict>
        <CalmMotionContext.Provider value={calm}>
          <BrowserRouter basename={basename}>
            <main id="main" tabIndex={-1}>
              <Suspense fallback={null}>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
            </main>
            {LazyDevPanel && (
              <Suspense fallback={null}>
                <LazyDevPanel preview={preview} />
              </Suspense>
            )}
          </BrowserRouter>
        </CalmMotionContext.Provider>
      </LazyMotion>
    </MotionConfig>
  );
}

export default App;
