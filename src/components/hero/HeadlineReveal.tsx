import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { m, type Variants } from "framer-motion";
import { cx } from "../../lib/cx";
import { ease, useCalmMotion } from "../../lib/motion";
import { POINTER_FX, matchesNow } from "../../lib/useMediaQuery";
import { PageTitle } from "../layout/PageTitle";

// The hero headline (design 7.2 moment 1, 1.4). The <h1> holds the whole text once, for screen
// readers; the three visible lines are aria-hidden. Each line is a nowrap block of words, each word
// a row of inline-block letters in the gold gradient (a vertical gradient reads as one across the
// letters). The letters rise 0.55em and fade in on mount, 0.45s each, staggered by
// min(12ms, 350ms / (letters − 1)), so any headline the validator accepts has its last letter
// moving by 350ms and finished by 800ms. Nothing waits for the font.
// The sheen: each line has an aria-hidden copy in a brighter gradient, split into letters the same
// way so it sits exactly on them, inside a masked window. The window slides right while the copy
// slides left by the same amount, so the bright band crosses still letters. It runs 850ms after
// mount, and again when a mouse comes onto the headline, at most every 3s. Calm mode shows the
// headline still, with no reveal and no sheen.

const SHEEN_DELAY_MS = 850;
const SHEEN_EVERY_MS = 3000;

const letter: Variants = {
  hidden: { y: "0.55em", opacity: 0 },
  shown: (delay: number) => ({ y: 0, opacity: 1, transition: { duration: 0.45, ease: ease.out, delay } }),
};

/** A line as words of letters: [["G","o","l","d",","]], [["f","o","r"],["e","v","e","r","y"]]. */
function split(line: string): string[][] {
  return line.split(" ").filter(Boolean).map((word) => Array.from(word));
}

export function HeadlineReveal({ lines, className }: { lines: readonly string[]; className?: string }) {
  const calm = useCalmMotion();
  const [play, setPlay] = useState(0);
  const lastPlay = useRef(0);
  const words = lines.map(split);
  const letters = words.flat(2).length;
  const stagger = letters > 1 ? Math.min(0.012, 0.35 / (letters - 1)) : 0;

  useEffect(() => {
    if (calm) return undefined;
    const t = window.setTimeout(() => {
      lastPlay.current = Date.now();
      setPlay((n) => n + 1);
    }, SHEEN_DELAY_MS);
    return () => window.clearTimeout(t);
  }, [calm]);

  const onPointerEnter = (e: ReactPointerEvent) => {
    if (calm || e.pointerType === "touch" || !matchesNow(POINTER_FX)) return;
    if (Date.now() - lastPlay.current < SHEEN_EVERY_MS) return;
    lastPlay.current = Date.now();
    setPlay((n) => n + 1);
  };

  let index = 0;
  return (
    <PageTitle className={cx("hero-title", className)}>
      <span className="sr-only">{lines.join(" ")}</span>
      <span aria-hidden="true" className="hero-lines" onPointerEnter={onPointerEnter}>
        {words.map((line, li) => (
          <span key={li} className="hero-line">
            <span className="hero-line-base">
              {line.map((word, wi) => (
                <span key={wi}>
                  {wi > 0 && " "}
                  <span className="hero-word">
                    {word.map((ch, ci) => {
                      const i = index++;
                      return calm ? (
                        <span key={ci} className="hero-letter gold-text">
                          {ch}
                        </span>
                      ) : (
                        <m.span key={ci} className="hero-letter gold-text" variants={letter} custom={i * stagger} initial="hidden" animate="shown">
                          {ch}
                        </m.span>
                      );
                    })}
                  </span>
                </span>
              ))}
            </span>
            {!calm && (
              // Keyed by the play count, so each run restarts the keyframes from the start.
              <span key={play} className="sheen-window hero-sheen" data-play={play > 0 || undefined}>
                <span className="sheen-copy hero-sheen-copy">
                  {line.map((word, wi) => (
                    <span key={wi}>
                      {wi > 0 && " "}
                      <span className="hero-word">
                        {word.map((ch, ci) => (
                          <span key={ci} className="hero-letter hero-sheen-letter">
                            {ch}
                          </span>
                        ))}
                      </span>
                    </span>
                  ))}
                </span>
              </span>
            )}
          </span>
        ))}
      </span>
    </PageTitle>
  );
}
