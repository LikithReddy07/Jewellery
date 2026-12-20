import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// The faces first, so they exist before Tailwind's layers name them (design 1.4).
import "./styles/fonts.css";
import "./styles/index.css";
import App from "./App";
import type { PreviewParams } from "./state/preview-params";

// DEV preview first (design 3.5). Vite turns import.meta.env.DEV into false in the build,
// so this import is dead code there and no preview chunk ships.
const boot: Promise<PreviewParams | null> = import.meta.env.DEV
  ? import("./dev/preview").then((m) => m.readPreview(window.location.search))
  : Promise.resolve(null);

void boot.then((preview) => {
  const container = document.getElementById("root");
  if (!container) return;
  createRoot(container).render(
    <StrictMode>
      <App preview={preview} />
    </StrictMode>,
  );
});
