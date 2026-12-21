import { catalog, pieceByCode } from "../config/catalog";
import type { Occasion } from "../config/content.types";
import { PieceCoins } from "../components/catalogue/PieceCoins";
import { HeaderBand } from "../components/layout/HeaderBand";
import { ArchRow } from "../components/motifs/ArchRow";
import { Kolam } from "../components/motifs/Kolam";
import { FramedPhoto } from "../components/ui/FramedPhoto";
import { IconArrowRight } from "../components/ui/icons";
import { PageLink } from "../components/ui/PageLink";
import { copy, plural } from "../lib/copy";
import { cx } from "../lib/cx";
import { SIZES } from "../lib/images";
import { THEME_CLASS } from "../lib/themes";

// The occasions index (design 1.10, review finding 10): not a card grid but a run of "function
// bands", one per occasion in `order`, so scrolling re-themes the page function by function, as the
// home picker does.
// - Each band is full width, painted with the occasion's theme gradient and its accent Kolam, and
//   about 60vh tall on laptops, with an ArchRow edge in the next band's colour.
// - Laptop: the arch photo in 5 columns, alternating sides, and beside it the name in display
//   ivory, the local name in the accent, the blurb, the piece count and up to four piece coins.
// - Phone and tablet: full-bleed, the photo centred and the text below it.
// The name is the band's link, stretched over the whole band.

/** Up to four coins: the pieces that can be booked now come first. */
function coinPieces(o: Occasion) {
  const pieces = o.pieceCodes.flatMap((code) => pieceByCode(code) ?? []);
  return [...pieces.filter((p) => p.available), ...pieces.filter((p) => !p.available)].slice(0, 4);
}

function OccasionBand({ occasion: o, index, next }: { occasion: Occasion; index: number; next: Occasion | undefined }) {
  const flip = index % 2 === 1;
  const id = `band-${o.slug}`;
  return (
    <li data-surface="dark" className={cx("occasion-band group theme-ground", THEME_CLASS[o.theme])}>
      <div className="wrap relative grid items-center gap-s8 pb-s12 pt-s11 lg:min-h-[60vh] lg:grid-cols-12 lg:gap-s6 lg:py-s12">
        {/* The accent Kolam sits behind the shrine as a halo, so the text side stays clear. */}
        <div className={cx("relative lg:col-span-5", flip ? "lg:order-2 lg:col-start-8" : "lg:col-start-1")}>
          <Kolam size={560} tone="accent" className="occasion-band-kolam" />
          <FramedPhoto photo={o.image} sizes={SIZES.band} className="occasion-band-photo relative mx-auto" />
        </div>
        <div className={cx("text-center lg:text-left", flip ? "lg:order-1 lg:col-span-6 lg:col-start-1" : "lg:col-span-6 lg:col-start-7")}>
          <h2 id={id} className="t-display text-ivory">
            <PageLink to={`/${o.path}`} className="stretched-link">
              {o.name}
            </PageLink>
          </h2>
          {o.localName && <p className="t-heading mt-s3 font-display italic text-[color:var(--accent)]">{o.localName}</p>}
          <p className="t-lead mx-auto mt-s6 max-w-[40ch] text-cream-2 lg:mx-0">{o.blurb}</p>
          <div className="mt-s7 flex flex-col items-center gap-s4 sm:flex-row sm:justify-center lg:justify-start">
            {o.pieceCodes.length > 0 && <PieceCoins pieces={coinPieces(o)} tone="dark" max={4} />}
            <span className="t-small inline-flex items-center gap-s2 font-semibold text-[color:var(--accent)]">
              {plural(o.pieceCodes.length, ...copy.pieces.count)}
              <IconArrowRight size={18} className="transition-transform duration-200 ease-out group-hover:translate-x-1" />
            </span>
          </div>
        </div>
      </div>
      {next ? <ArchRow theme={next.theme} className="absolute inset-x-0 bottom-0" /> : <ArchRow surface="noir" className="absolute inset-x-0 bottom-0" />}
    </li>
  );
}

export default function OccasionsPage() {
  const { occasions } = catalog;
  return (
    <>
      <HeaderBand
        flush
        surface="kumkum"
        kicker={copy.nav.occasions}
        title={copy.pages.occasionsTitle}
        sub={copy.occasions.sub}
        nextTheme={occasions[0]?.theme}
      />
      <ol aria-label={copy.nav.occasions}>
        {occasions.map((o, i) => (
          <OccasionBand key={o.slug} occasion={o} index={i} next={occasions[i + 1]} />
        ))}
      </ol>
    </>
  );
}
