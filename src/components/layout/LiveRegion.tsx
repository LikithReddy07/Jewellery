import { createPortal } from "react-dom";
import { useUiLive } from "../../state/ui-context";

/**
 * The shell's one polite live region (design 6.9, 10.2): route titles, bag adds and removals, and
 * toasts. It lives in #overlay-root, outside #root, so it is still heard while an overlay makes
 * #root inert.
 */
export function LiveRegion() {
  const { liveText } = useUiLive();
  const root = document.getElementById("overlay-root");
  if (!root) return null;
  return createPortal(
    <div className="sr-only" aria-live="polite" aria-atomic="true">
      {liveText}
    </div>,
    root,
  );
}
