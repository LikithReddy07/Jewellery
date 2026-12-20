import { createPortal } from "react-dom";
import { AnimatePresence, m } from "framer-motion";
import { ease, useCalmMotion } from "../../lib/motion";
import { LAPTOP, useMediaQuery } from "../../lib/useMediaQuery";
import { useUi, useUiLive } from "../../state/ui-context";
import { useShellSlots } from "../layout/shell-context";
import { KasuCoin } from "../motifs/KasuCoin";

// Toasts (design 1.7 Layers, 7.3). While an overlay is open they render in the top overlay's own
// slot, above its footer, so a scrim never hides them. Otherwise phones and tablets show them in
// the BottomStack, 12px above whatever sits at the bottom, and laptops at the bottom centre. The
// live region reads them out (UiProvider), so the list itself is not a live region.

export function Toasts() {
  const { toasts } = useUiLive();
  const { topToastSlot, dismissToast } = useUi();
  const { toastSlot } = useShellSlots();
  const laptop = useMediaQuery(LAPTOP);
  const calm = useCalmMotion();

  const motion = calm
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0, transition: { duration: 0.16 } }, transition: { duration: 0.2 } }
    : {
        initial: { opacity: 0, y: 12 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, transition: { duration: 0.16 } },
        transition: { duration: 0.2, ease: ease.out },
      };

  const list = (
    <ol className="toast-list">
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <m.li key={t.id} className="toast" {...motion}>
            <KasuCoin size={18} className="shrink-0" />
            <span className="t-small min-w-0 flex-1 text-ivory">{t.text}</span>
            {t.action && (
              <button
                type="button"
                className="toast-action t-button"
                onClick={() => {
                  t.action?.onClick();
                  dismissToast(t.id);
                }}
              >
                {t.action.label}
              </button>
            )}
          </m.li>
        ))}
      </AnimatePresence>
    </ol>
  );

  if (topToastSlot) return createPortal(list, topToastSlot);
  if (!laptop) return toastSlot ? createPortal(list, toastSlot) : null;
  const root = document.getElementById("overlay-root");
  return root ? createPortal(<div className="toast-dock">{list}</div>, root) : null;
}
