import { useEffect, useRef, useState } from "react";
import { cx } from "../../lib/cx";
import { useCalmMotion } from "../../lib/motion";
import { useInViewOnce } from "../../lib/useInViewOnce";

// Gold display type with the sheen (design 1.2, 7.2 moment 1). Dark surfaces and 24px and up only.
//
// The sheen is an aria-hidden copy of the text in a brighter gradient, inside a window whose mask
// is a narrow band. The window slides right while the copy slides left by the same amount, so the
// copy stays exactly on the text while the bright band crosses it. Both are CSS keyframes on
// transform (.sheen-window in index.css). Section titles run it once, when they first come into
// view; the hero runs it after mount. Calm mode has no sheen.

interface GoldTextProps {
  children: string;
  /** "block" for a heading's whole line box, "inline" to sit in running text. */
  display?: "block" | "inline";
  sheen?: "none" | "in-view" | "mount";
  /** For sheen="mount": the wait before it runs, in ms. */
  delayMs?: number;
  className?: string;
}

export function GoldText({ children, display = "block", sheen = "in-view", delayMs = 850, className }: GoldTextProps) {
  const calm = useCalmMotion();
  const host = useRef<HTMLSpanElement>(null);
  const inView = useInViewOnce(host, { rootMargin: "0px 0px -15% 0px" });
  const [playing, setPlaying] = useState(false);
  const played = useRef(false);

  useEffect(() => {
    if (calm || played.current || sheen === "none") return undefined;
    if (sheen === "in-view" && !inView) return undefined;
    const t = window.setTimeout(
      () => {
        played.current = true;
        setPlaying(true);
      },
      sheen === "mount" ? delayMs : 120,
    );
    return () => window.clearTimeout(t);
  }, [calm, sheen, inView, delayMs]);

  const withSheen = sheen !== "none" && !calm;
  return (
    <span ref={host} className={cx("gold-sheen", display === "block" ? "block" : "inline-block", className)}>
      <span className="gold-text">{children}</span>
      {withSheen && (
        <span aria-hidden="true" className="sheen-window" data-play={playing || undefined} onAnimationEnd={() => setPlaying(false)}>
          <span className="sheen-copy">{children}</span>
        </span>
      )}
    </span>
  );
}
