import type { ReactNode } from "react";
import type { Photo } from "../../config/content.types";
import { cx } from "../../lib/cx";
import { ArchRow } from "../motifs/ArchRow";
import { Kolam } from "../motifs/Kolam";
import { FramedPhoto } from "../ui/FramedPhoto";
import { GoldText } from "../ui/GoldText";
import { PageTitle } from "./PageTitle";

// The dark band that opens a page (design 1.10: collections, looks, the occasion and how-it-works
// headers): a label, the page's <h1> in gold display type, a lead line and, optionally, the page's
// opening photo in an arch frame. An ArchRow in the next section's colour closes it.

interface HeaderBandProps {
  surface?: "noir" | "kumkum";
  kicker?: string;
  title: string;
  sub?: ReactNode;
  /** The photo the route preloads (design 5.5): rendered eagerly with the same sizes. */
  photo?: { photo: Photo; sizes: string };
  /** The surface of the section that follows. */
  next?: "ivory" | "kumkum" | "noir";
  children?: ReactNode;
}

export function HeaderBand({ surface = "noir", kicker, title, sub, photo, next = "ivory", children }: HeaderBandProps) {
  return (
    <section data-surface="dark" className={cx(surface === "kumkum" ? "surface-kumkum" : "surface-noir", "relative overflow-hidden")}>
      {!photo && <Kolam size={240} className="pointer-events-none absolute -right-14 -top-12 opacity-[0.08] lg:right-[6%] lg:top-s8 lg:opacity-[0.1]" />}
      <div className={cx("wrap relative pb-s12 pt-s10 lg:pb-s13 lg:pt-s12", photo && "lg:grid lg:grid-cols-12 lg:items-center lg:gap-s6")}>
        <div className={photo ? "lg:col-span-7" : undefined}>
          {kicker && <p className="t-label text-gold-ink">{kicker}</p>}
          <PageTitle className={cx("t-display max-w-[15em]", kicker && "mt-s5")}>
            <GoldText>{title}</GoldText>
          </PageTitle>
          {sub && <div className="t-lead mt-s6 max-w-[46ch] text-cream-2">{sub}</div>}
          {children && <div className="mt-s7">{children}</div>}
        </div>
        {photo && (
          <FramedPhoto
            photo={photo.photo}
            sizes={photo.sizes}
            priority
            className="mx-auto mt-s7 w-[min(72vw,320px)] lg:col-span-4 lg:col-start-9 lg:mt-0 lg:w-full"
          />
        )}
      </div>
      <ArchRow surface={next} className="absolute inset-x-0 bottom-0" />
    </section>
  );
}
