import type { ReactNode } from "react";
import type { Accent, Photo, Theme } from "../../config/content.types";
import { cx } from "../../lib/cx";
import { SIZES } from "../../lib/images";
import { ACCENT_CLASS, THEME_CLASS } from "../../lib/themes";
import { Arch } from "../motifs/Arch";
import { ArchRow } from "../motifs/ArchRow";
import { Kolam } from "../motifs/Kolam";
import { GoldText } from "../ui/GoldText";
import { Picture } from "../ui/Picture";
import { Breadcrumb, type Crumb } from "./Breadcrumb";
import { PageTitle } from "./PageTitle";

// The header band of a collection or an occasion (design 1.10).
// - Collection: surface-noir, the name in gold display type, and the collection's accent glowing
//   behind the cover. Occasion: the occasion's theme gradient and its accent Kolam, with the name
//   in ivory (1.3: gold type on the lighter theme stops is too faint) and the local name in the
//   accent.
// - Laptop: the breadcrumb, the name, the lead and the stats line on the left, and the cover in a
//   gold-framed arch on the right, sized so the filter bar under the band still shows on the first
//   screen (.cover-slot in index.css).
// - Phone and tablet: the same cover as a 160px strip at 35% that fades to the ground, behind the
//   title.
// It is one <img> for both layouts, rendered eagerly with SIZES.headerCover, the sizes the route
//   file preloads it with (design 5.5), so the preload is used and never fetched twice.

interface CoverHeaderProps {
  /** An occasion theme, or the collection's noir. */
  theme?: Theme;
  /** The collection's accent, for the glow behind the cover. */
  accent?: Accent;
  crumbs: readonly Crumb[];
  title: string;
  /** The local name under an occasion's title. */
  subtitle?: string;
  lead: string;
  meta?: ReactNode;
  photo: Photo;
}

export function CoverHeader({ theme, accent, crumbs, title, subtitle, lead, meta, photo }: CoverHeaderProps) {
  const themed = theme !== undefined;
  return (
    <section
      data-surface="dark"
      className={cx("relative overflow-hidden", themed ? cx("theme-ground", THEME_CLASS[theme]) : "surface-noir", accent && ACCENT_CLASS[accent])}
    >
      {themed && <Kolam size={440} tone="accent" className="cover-kolam" />}
      <div className="wrap lg:relative lg:grid lg:grid-cols-12 lg:items-center lg:gap-s6 lg:pb-s11 lg:pt-s10">
        <div className="cover-slot lg:col-span-4 lg:col-start-9 lg:row-start-1">
          <span aria-hidden="true" className="cover-glow" />
          <div className="cover-window">
            <Arch variant="frame" tone="gold" inset={2.4} className="framed-arch hidden lg:block" />
            <Picture photo={photo} sizes={SIZES.headerCover} priority tone="dark" className="cover-picture" />
          </div>
        </div>
        <div className="relative pb-s11 pt-[116px] lg:col-span-7 lg:row-start-1 lg:pb-0 lg:pt-0">
          <Breadcrumb crumbs={crumbs} className="mb-s6 hidden lg:block" />
          <PageTitle className="t-display max-w-[14em]">{themed ? <span className="block text-ivory">{title}</span> : <GoldText>{title}</GoldText>}</PageTitle>
          {subtitle && <p className="t-heading mt-s3 font-display italic text-[color:var(--accent)]">{subtitle}</p>}
          <p className="t-lead mt-s6 max-w-[46ch] text-cream-2">{lead}</p>
          {meta && <p className={cx("t-small mt-s6", themed ? "text-[color:var(--accent)]" : "text-gold-ink")}>{meta}</p>}
        </div>
      </div>
      <ArchRow surface="ivory" className="absolute inset-x-0 bottom-0" />
    </section>
  );
}
