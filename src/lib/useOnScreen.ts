import { useEffect, useState, type RefObject } from "react";

/**
 * True while the element is on screen, so ambient loops can pause offscreen (design 7.1: an
 * IntersectionObserver toggles data-paused, and CSS pauses the animation). True where
 * IntersectionObserver is missing, so nothing stays paused by accident.
 */
export function useOnScreen(ref: RefObject<HTMLElement | null>): boolean {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return undefined;
    const io = new IntersectionObserver((entries) => setVisible(entries.some((e) => e.isIntersecting)));
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return visible;
}
