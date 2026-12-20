import { useEffect, useState, type RefObject } from "react";

/**
 * True once the element has entered the viewport, and from then on (design 3.4). Without
 * IntersectionObserver it is true at once, so nothing waits for an observer that never fires.
 */
export function useInViewOnce(ref: RefObject<Element | null>, { rootMargin = "0px" }: { rootMargin?: string } = {}): boolean {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (seen) return undefined;
    const el = ref.current;
    if (!el) return undefined;
    if (typeof IntersectionObserver === "undefined") {
      setSeen(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSeen(true);
          io.disconnect();
        }
      },
      { rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin, seen]);
  return seen;
}
