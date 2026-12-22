import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// The faces first, so they exist before Tailwind's layers name them (design 1.4).
import "./styles/fonts.css";
import "./styles/index.css";
import App from "./App";
import { setPreviewToday } from "./lib/clock";
import { setPreviewLampSweep } from "./lib/motion";
import { loadFirstPage } from "./lib/prefetch";
import type { PreviewParams } from "./state/preview-params";

// DEV preview first (design 3.5). Vite turns import.meta.env.DEV into false in the build,
// so this import is dead code there and no preview chunk ships.
const boot: Promise<PreviewParams | null> = import.meta.env.DEV
  ? import("./dev/preview").then((m) => m.readPreview(window.location.search))
  : Promise.resolve(null);

/** The longest the first render waits for its page's chunk, in ms. */
const FIRST_PAGE_WAIT = 1000;

// The first page's chunk as well, so the first commit holds the page rather than its skeleton
// (src/lib/prefetch.ts). A chunk later than FIRST_PAGE_WAIT doesn't hold back the shell: the app
// renders with the page's skeleton, and the page replaces it when the same import resolves
// (React.lazy in src/App.tsx). A failed import still renders; the route's error boundary handles it.
const firstPage = new Promise<void>((resolve) => {
  const late = window.setTimeout(resolve, FIRST_PAGE_WAIT);
  const done = () => {
    window.clearTimeout(late);
    resolve();
  };
  loadFirstPage(window.location.pathname).then(done, done);
});

void Promise.all([boot, firstPage]).then(([preview]) => {
  const container = document.getElementById("root");
  if (!container) return;

  if (import.meta.env.DEV && preview?.og === "template") {
    // The link-preview base for npm run og-base (design 5.4). The faces load only on first use, so
    // the template renders once all three it sets have loaded (special's rule for its OG card).
    // A face that fails or comes back empty would put a fallback into the capture, so then
    // nothing renders and <html data-og-error="fonts"> tells the script.
    const faces = Promise.all([
      document.fonts.load('500 48px "Temple Display"'),
      document.fonts.load('italic 400 28px "Temple Display"'),
      document.fonts.load('500 16px "Temple Sans"'),
    ]).then(
      (sets) => sets.every((set) => set.length > 0 && set.every((face) => face.status === "loaded")),
      () => false,
    );
    void Promise.all([import("./dev/OgTemplate"), faces]).then(([og, loaded]) => {
      if (!loaded) {
        document.documentElement.setAttribute("data-og-error", "fonts");
        return;
      }
      createRoot(container).render(
        <StrictMode>
          <og.OgTemplate />
        </StrictMode>,
      );
    });
    return;
  }

  // DEV ?today= (already validated by the preview parser) moves the bag's idea of today (design 6.2).
  if (preview?.today) setPreviewToday(preview.today);
  // DEV ?lamp=sweep: the hero lamp sweeps on a laptop as it does on touch (design 3.5).
  if (preview?.lamp === "sweep") setPreviewLampSweep(true);
  createRoot(container).render(
    <StrictMode>
      <App preview={preview} />
    </StrictMode>,
  );
});
