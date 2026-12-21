import { useEffect, useRef, useState } from "react";
import { m } from "framer-motion";
import type { Piece } from "../../config/content.types";
import { copy, fill } from "../../lib/copy";
import { cx } from "../../lib/cx";
import { ease, useCalmMotion } from "../../lib/motion";
import { useSaved } from "../../state/saved-context";
import type { SaveResult } from "../../state/saved-store";
import { IconHeart } from "./icons";

// The heart (design 1.8 piece card, 7.3 heart toggle): a 44px toggle. aria-pressed carries the
// state and the filled ruby heart shows it, so colour is never the only signal. Each toggle bumps
// it (scale 1 → 1.25 → 1 over 300ms) and saving throws a small gold spark; calm mode does neither.
// The saved store confirms each toggle with a toast and reads it out in the live region.

interface HeartButtonProps {
  piece: Pick<Piece, "code" | "name">;
  /** "light" on ivory and sandal (an ink heart), "dark" on noir and the themes (an ivory one). */
  tone?: "light" | "dark";
  className?: string;
  onToggle?: (result: SaveResult) => void;
}

const RAYS = [0, 60, 120, 180, 240, 300];

export function HeartButton({ piece, tone = "light", className, onToggle }: HeartButtonProps) {
  const saved = useSaved();
  const calm = useCalmMotion();
  const on = saved.has(piece.code);
  const [sparks, setSparks] = useState(0);
  // No bump on the first render, only when the state changes (as CountBadge).
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
  }, []);

  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={fill(copy.saved.save, { name: piece.name })}
      data-heart=""
      data-on={on || undefined}
      className={cx("heart-btn", tone === "dark" ? "heart-btn-dark" : "heart-btn-light", className)}
      onClick={() => {
        const result = saved.toggle(piece.code);
        if (result === "saved") setSparks((n) => n + 1);
        onToggle?.(result);
      }}
    >
      <m.span
        key={on ? "on" : "off"}
        className="heart-glyph"
        initial={mounted.current ? { scale: 1 } : false}
        animate={calm ? undefined : { scale: [1, 1.25, 1] }}
        transition={{ duration: 0.3, ease: ease.out }}
      >
        <IconHeart filled={on} size={22} />
      </m.span>
      {sparks > 0 && !calm && (
        <m.span
          key={sparks}
          aria-hidden="true"
          className="heart-spark"
          initial={{ opacity: 1, scale: 0.55 }}
          animate={{ opacity: 0, scale: 1.3 }}
          transition={{ duration: 0.5, ease: ease.out }}
        >
          <svg viewBox="0 0 44 44" width="44" height="44" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            {RAYS.map((deg) => (
              <path key={deg} d="M22 4v5" transform={`rotate(${deg} 22 22)`} />
            ))}
          </svg>
        </m.span>
      )}
    </button>
  );
}
