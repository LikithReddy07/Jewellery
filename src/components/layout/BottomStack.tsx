import { useEffect, useRef, useState } from "react";
import { m } from "framer-motion";
import { ease, useCalmMotion } from "../../lib/motion";
import { TabBar } from "./TabBar";

// Everything pinned to the bottom edge on phones and tablets (design 1.7), in one fixed
// column-reverse flex column so nothing can overlap or float: the tab bar at the bottom, a page's
// action bar on it, and the toasts 12px above whatever is below them. While a text field has focus
// the whole column moves down by the tab bar's measured height, so the action bar and the toasts
// land on the bottom edge instead of floating over the keyboard. Laptops don't render it.

const NOT_TEXT = new Set(["checkbox", "radio", "range", "button", "submit", "reset", "file", "color", "image", "hidden"]);

function isTextField(el: Element | null): boolean {
  if (el instanceof HTMLInputElement) return !NOT_TEXT.has(el.type);
  return el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement || (el instanceof HTMLElement && el.isContentEditable);
}

interface BottomStackProps {
  actionSlotRef: (el: HTMLDivElement | null) => void;
  toastSlotRef: (el: HTMLDivElement | null) => void;
}

export function BottomStack({ actionSlotRef, toastSlotRef }: BottomStackProps) {
  const calm = useCalmMotion();
  const tabbar = useRef<HTMLElement>(null);
  const [tabHeight, setTabHeight] = useState(64);
  const [typing, setTyping] = useState(false);

  // The tab bar's height includes the safe-area inset, so it is measured, not assumed.
  useEffect(() => {
    const el = tabbar.current;
    if (!el) return undefined;
    const measure = () => setTabHeight(el.offsetHeight);
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const update = () => setTyping(isTextField(document.activeElement));
    // On focusout the next element isn't focused yet; look once the move has settled.
    const onFocusOut = () => requestAnimationFrame(update);
    document.addEventListener("focusin", update);
    document.addEventListener("focusout", onFocusOut);
    return () => {
      document.removeEventListener("focusin", update);
      document.removeEventListener("focusout", onFocusOut);
    };
  }, []);

  return (
    <m.div
      className="bottom-stack lg:hidden"
      initial={false}
      animate={{ y: typing ? tabHeight : 0 }}
      transition={calm ? { duration: 0 } : { duration: 0.22, ease: ease.standard }}
    >
      <TabBar ref={tabbar} />
      <div ref={actionSlotRef} className="bottom-action-slot" />
      <div ref={toastSlotRef} className="bottom-toast-slot" />
    </m.div>
  );
}
