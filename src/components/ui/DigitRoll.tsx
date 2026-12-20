import { AnimatePresence, m, type Variants } from "framer-motion";
import { cx } from "../../lib/cx";
import { springs, useCalmMotion } from "../../lib/motion";

// Rolling digits (design 7.2 moment 3), from special's DigitRoll: fixed slots under a static mask,
// an upward roll on springs.roll, a 150ms crossfade in calm mode, the value read once from a
// sr-only span. Three changes make it safe for Indian grouping:
// 1. Slots are keyed from the right. Commas sit at right-hand positions 3, 6, 9…, so a key is always
//    a comma or always a digit, and ₹9,93,225 → ₹10,51,650 rolls each digit in place and only adds
//    the leading "1".
// 2. Commas are static 0.3em slots that never roll; digits get 0.62em slots.
// 3. The stagger runs from the right (18ms a slot), so the units move first.
// Leading slots gained or lost fade in or out. The ₹ is a .rupee span outside the roll.

const FADE = { duration: 0.15, ease: "linear" } as const;

interface Custom {
  delayMs: number;
  calm: boolean;
}

const roll: Variants = {
  enter: ({ calm }: Custom) => (calm ? { opacity: 0 } : { opacity: 0, y: "62%" }),
  center: ({ calm, delayMs }: Custom) => ({ opacity: 1, y: "0%", transition: calm ? FADE : { ...springs.roll, delay: delayMs / 1000 } }),
  exit: ({ calm, delayMs }: Custom) =>
    calm ? { opacity: 0, transition: FADE } : { opacity: 0, y: "-62%", transition: { ...springs.roll, delay: delayMs / 1000 } },
};

const slotFade = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: FADE } as const;

function DigitSlot({ digit, delayMs, calm }: { digit: string; delayMs: number; calm: boolean }) {
  const custom: Custom = { delayMs, calm };
  return (
    <m.span className="digit-slot" {...slotFade}>
      {/* The exiting digit takes the latest delay through AnimatePresence's custom. */}
      <AnimatePresence initial={false} custom={custom}>
        <m.span key={digit} custom={custom} variants={roll} initial="enter" animate="center" exit="exit" className="digit-char">
          {digit}
        </m.span>
      </AnimatePresence>
    </m.span>
  );
}

interface DigitRollProps {
  /** Digits and commas, for example "14,02,200". */
  value: string;
  className?: string;
}

export function DigitRoll({ value, className }: DigitRollProps) {
  const calm = useCalmMotion();
  const chars = Array.from(value);
  return (
    <span className={cx("digit-roll", className)}>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true" className="inline-flex">
        <AnimatePresence initial={false}>
          {chars.map((ch, i) => {
            const r = chars.length - 1 - i;
            return ch === "," ? (
              <m.span key={r} className="digit-comma" {...slotFade}>
                ,
              </m.span>
            ) : (
              <DigitSlot key={r} digit={ch} delayMs={r * 18} calm={calm} />
            );
          })}
        </AnimatePresence>
      </span>
    </span>
  );
}
