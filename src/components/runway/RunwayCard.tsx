import type { FocusEvent } from "react";
import { m, useTransform, type MotionValue } from "framer-motion";
import { collectionStats } from "../../config/catalog";
import type { Collection } from "../../config/content.types";
import { copy, plural } from "../../lib/copy";
import { cx } from "../../lib/cx";
import { SIZES } from "../../lib/images";
import { ACCENT_CLASS } from "../../lib/themes";
import { Arch } from "../motifs/Arch";
import { IconArrowRight } from "../ui/icons";
import { PageLink } from "../ui/PageLink";
import { Picture } from "../ui/Picture";

// A runway card (design 1.10 Home §4): the cover as a 4:5 arch with the collection's accent glowing
// behind it, then the name, the story and the stats. The card is as wide as its cover (review
// finding 2). On the pinned laptop runway the photo drifts ±24px inside its arch as the card
// crosses the screen, from a photo 48px wider than the arch, so the edges never show.

interface Parallax {
  progress: MotionValue<number>;
  /** The runway progress at which this card enters from the right and leaves on the left. */
  range: [number, number];
}

function ParallaxCover({ collection: c, parallax }: { collection: Collection; parallax: Parallax }) {
  const x = useTransform(parallax.progress, parallax.range, [24, -24]);
  return (
    <span className={cx("runway-cover", ACCENT_CLASS[c.accent])}>
      <span aria-hidden="true" className="runway-glow" />
      <span className="runway-photo arch">
        <m.span className="runway-parallax" style={{ x }}>
          <Picture photo={c.cover} sizes={SIZES.runway} tone="dark" className="block h-full w-full" />
        </m.span>
      </span>
    </span>
  );
}

function StillCover({ collection: c }: { collection: Collection }) {
  return (
    <span className={cx("runway-cover", ACCENT_CLASS[c.accent])}>
      <span aria-hidden="true" className="runway-glow" />
      <span className="runway-photo arch">
        <Picture photo={c.cover} sizes={SIZES.runway} tone="dark" className="block h-full w-full" />
      </span>
    </span>
  );
}

interface RunwayCardProps {
  collection: Collection;
  parallax?: Parallax;
  onFocus?: (e: FocusEvent<HTMLAnchorElement>) => void;
}

export function RunwayCard({ collection: c, parallax, onFocus }: RunwayCardProps) {
  return (
    <PageLink to={`/${c.path}`} className="runway-card group" data-cursor="view" onFocus={onFocus}>
      {parallax ? <ParallaxCover collection={c} parallax={parallax} /> : <StillCover collection={c} />}
      <span className="t-heading mt-s5 block text-balance text-ivory">{c.name}</span>
      <span className="t-body runway-story mt-s2 block text-cream-2">{c.story}</span>
      <span className="t-small mt-s3 inline-flex items-center gap-s2 font-semibold text-gold-ink">
        {collectionStats(c)}
        <IconArrowRight size={16} className="transition-transform duration-200 ease-out group-hover:translate-x-1" />
      </span>
    </PageLink>
  );
}

/** The last card: every collection, as an arch outline holding the count. */
export function RunwayAllCard({ total, onFocus }: { total: number; onFocus?: (e: FocusEvent<HTMLAnchorElement>) => void }) {
  return (
    <PageLink to="/collections/" className="runway-card runway-all group" onFocus={onFocus}>
      <span className="runway-cover">
        <span className="runway-all-arch">
          <Arch tone="gold" finial={false} className="runway-all-outline" />
          <span aria-hidden="true" className="numeral-outline runway-all-numeral">
            {String(total).padStart(2, "0")}
          </span>
        </span>
      </span>
      <span className="t-heading mt-s5 inline-flex items-center gap-s3 text-ivory">
        {plural(total, ...copy.runway.all)}
        <IconArrowRight size={20} className="transition-transform duration-200 ease-out group-hover:translate-x-1" />
      </span>
    </PageLink>
  );
}
