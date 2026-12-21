import type { ReactNode } from "react";
import type { Photo, Theme } from "../../config/content.types";
import { cx } from "../../lib/cx";
import { ArchRow } from "../motifs/ArchRow";
import { Kolam } from "../motifs/Kolam";
import { FramedPhoto } from "../ui/FramedPhoto";
import { GoldText } from "../ui/GoldText";
import { KeepHyphens } from "../ui/KeepHyphens";
import { PageTitle } from "./PageTitle";

// The dark band that opens a page (design 1.10: the collections, occasions, looks and saved
// indexes, how it works): a label, the page's <h1> in gold display type, a lead line and,
// optionally, the page's opening photo in an arch frame. An ArchRow in the next section's colour
// closes it.

interface HeaderBandProps {
  surface?: "noir" | "kumkum";
  kicker?: string;
  title: string;
  sub?: ReactNode;
  /** The photo the route preloads (design 5.5): rendered eagerly with the same sizes. */
  photo?: { photo: Photo; sizes: string };
  /** The surface of the section that follows. */
  next?: "ivory" | "kumkum" | "noir";
  /** Or the occasion theme of the band that follows (the occasions index). */
  nextTheme?: Theme;
  /** The index bands: 280px tall on phones and 44vh on laptops, with the text centred in it. */
  tall?: boolean;
  /** Less room at the bottom, for a band whose next section continues the same dark ground. */
  flush?: boolean;
  children?: ReactNode;
}

export function HeaderBand({ surface = "noir", kicker, title, sub, photo, next = "ivory", nextTheme, tall = false, flush = false, children }: HeaderBandProps) {
  const body = (
    <div
      className={cx(
        "wrap relative pt-s10 lg:pt-s12",
        flush ? "pb-s9 lg:pb-s10" : "pb-s12 lg:pb-s13",
        photo && "lg:grid lg:grid-cols-12 lg:items-center lg:gap-s6",
      )}
    >
      <div className={photo ? "lg:col-span-7" : undefined}>
        {kicker && <p className="t-label text-gold-ink">{kicker}</p>}
        <PageTitle className={cx("t-display max-w-[15em]", kicker && "mt-s5")}>
          <GoldText>{title}</GoldText>
        </PageTitle>
        {sub && <div className="t-lead mt-s6 max-w-[46ch] text-pretty text-cream-2">{typeof sub === "string" ? <KeepHyphens text={sub} /> : sub}</div>}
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
  );
  return (
    <section
      data-surface="dark"
      className={cx(
        surface === "kumkum" ? "surface-kumkum" : "surface-noir",
        "relative overflow-hidden",
        tall && "flex min-h-[280px] flex-col justify-center lg:min-h-[44vh]",
      )}
    >
      {!photo && <Kolam size={240} className="pointer-events-none absolute -right-14 -top-12 opacity-[0.08] lg:right-[6%] lg:top-s8 lg:opacity-[0.1]" />}
      {/* A flex item with auto margins shrinks to its content, so the tall band's .wrap sits in a
          plain block that stretches; width: 100% would add the content-box padding on top. */}
      {tall ? <div>{body}</div> : body}
      <ArchRow surface={next} theme={nextTheme} className="absolute inset-x-0 bottom-0" />
    </section>
  );
}
