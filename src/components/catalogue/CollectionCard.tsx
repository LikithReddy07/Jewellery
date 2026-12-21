import type { Collection } from "../../config/content.types";
import { collectionStats } from "../../config/catalog";
import { copy } from "../../lib/copy";
import { cx } from "../../lib/cx";
import { SIZES } from "../../lib/images";
import { ACCENT_CLASS } from "../../lib/themes";
import { IconArrowRight } from "../ui/icons";
import { PageLink } from "../ui/PageLink";
import { Picture } from "../ui/Picture";

// Collection cards (design 1.10). The cursor ring says "View" over both (design 7.2 moment 8).
// - "feature", the Collections index lookbook: the cover as an arch at the card's width with the
//   collection's accent glowing behind it, an outline numeral over the arch's top left (centred on
//   a disc over the arch on phones), then the name, the story, the stats and "See the collection".
//   Hover on a fine pointer scales the cover 1.04 and brings the glow up.
// - "compact", the "Other collections" row: a small arch, the name and the stats.

interface CollectionCardProps {
  collection: Collection;
  variant?: "feature" | "compact";
  /** Feature cards: the 1-based position for the numeral, and whether this is a 7-column card. */
  index?: number;
  wide?: boolean;
  className?: string;
}

export function CollectionCard({ collection: c, variant = "feature", index = 1, wide = false, className }: CollectionCardProps) {
  if (variant === "compact") {
    return (
      <PageLink to={`/${c.path}`} className={cx("group block", className)} data-cursor="view">
        <Picture photo={c.cover} sizes={SIZES.compactCard} className="arch block aspect-[4/5] w-full" />
        <span className="t-card mt-s4 block text-balance text-ink">{c.name}</span>
        <span className="t-small mt-s1 block text-ink-2">{collectionStats(c)}</span>
      </PageLink>
    );
  }
  return (
    <PageLink to={`/${c.path}`} className={cx("lookbook-card group block", ACCENT_CLASS[c.accent], className)} data-cursor="view">
      <span className="relative block">
        <span aria-hidden="true" className="lookbook-glow" />
        <Picture photo={c.cover} sizes={wide ? SIZES.lookbookWide : SIZES.lookbookNarrow} className="arch relative block aspect-[4/5] w-full" />
        <span aria-hidden="true" className="lookbook-numeral numeral-outline">
          {String(index).padStart(2, "0")}
        </span>
      </span>
      <span className={cx("mt-s6 block text-balance text-ink lg:mt-s7", wide ? "t-title lg:t-display" : "t-title")}>{c.name}</span>
      <span className="t-lead mt-s4 block max-w-[40ch] text-ink-2">{c.story}</span>
      <span className="t-small mt-s5 block text-ink-2">{collectionStats(c)}</span>
      <span className="link-light t-small mt-s3 inline-flex min-h-[44px] items-center gap-s2">
        {copy.pages.seeCollection}
        <IconArrowRight size={16} className="transition-transform duration-200 ease-out group-hover:translate-x-1" />
      </span>
    </PageLink>
  );
}
