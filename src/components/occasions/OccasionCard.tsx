import { forwardRef, type KeyboardEvent } from "react";
import { m } from "framer-motion";
import type { Occasion } from "../../config/content.types";
import { cx } from "../../lib/cx";
import { SIZES } from "../../lib/images";
import { springs, useCalmMotion } from "../../lib/motion";
import { THEME_CLASS } from "../../lib/themes";
import { Picture } from "../ui/Picture";

// An occasion in the picker (design 1.10 Home §2, 7.2 moment 2): a radio in the radiogroup, with a
// 4:5 arch photo, the name in display type and the local name. The selected card lifts 6px and
// scales to 1.02 on springs.ui, its 2px accent ring fades in, and the others rest at 70%. Calm mode
// keeps them still and only fades. The photo is decorative here: the name is the radio's name.

interface OccasionCardProps {
  occasion: Occasion;
  checked: boolean;
  onSelect(): void;
  onKeyDown(e: KeyboardEvent<HTMLButtonElement>): void;
}

export const OccasionCard = forwardRef<HTMLButtonElement, OccasionCardProps>(function OccasionCard({ occasion: o, checked, onSelect, onKeyDown }, ref) {
  const calm = useCalmMotion();
  const lift = calm ? { opacity: checked ? 1 : 0.7 } : { y: checked ? -6 : 0, scale: checked ? 1.02 : 1, opacity: checked ? 1 : 0.7 };
  return (
    <m.button
      ref={ref}
      type="button"
      role="radio"
      aria-checked={checked}
      tabIndex={checked ? 0 : -1}
      className={cx("occasion-card", THEME_CLASS[o.theme])}
      initial={false}
      animate={lift}
      transition={calm ? { duration: 0.12 } : springs.ui}
      onClick={onSelect}
      onKeyDown={onKeyDown}
    >
      <span aria-hidden="true" className="occasion-card-photo">
        <Picture photo={o.image} sizes={SIZES.occasionCard} tone="dark" alt="" className="arch block aspect-[4/5] w-full" />
        <m.span
          aria-hidden="true"
          className="occasion-card-ring arch"
          initial={false}
          animate={{ opacity: checked ? 1 : 0 }}
          transition={{ duration: calm ? 0.12 : 0.24 }}
        />
      </span>
      <span className="t-heading mt-s4 block text-balance text-ivory">{o.name}</span>
      {o.localName && <span className="t-small mt-s1 block text-cream-2">{o.localName}</span>}
    </m.button>
  );
});
