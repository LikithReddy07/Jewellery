import { useEffect, useRef, useState } from "react";
import type { Piece } from "../../config/content.types";
import { copy, fill } from "../../lib/copy";
import { cx } from "../../lib/cx";
import { useHandoffArrival } from "../../lib/handoff";
import { SIZES } from "../../lib/images";
import { LAPTOP, useMediaQuery } from "../../lib/useMediaQuery";
import { Arch } from "../motifs/Arch";
import { Kolam } from "../motifs/Kolam";
import { IconButton } from "../ui/IconButton";
import { IconZoomIn } from "../ui/icons";
import { Picture } from "../ui/Picture";
import { Loupe } from "./Loupe";

// The piece gallery (design 1.10 Piece, 7.2 moment 5).
// - Laptop: the main photo, arch-top 4:5 in the gold-1 double-line frame, sized so the frame (and
//   the thumbnails, when there are any) fits the first screen under the header (.piece-stage).
//   The loupe runs on hover, a click or the Zoom button in its corner opens the zoom gallery, a
//   row of 64px coin thumbnails switches the photo, and the collection's name runs up the column's
//   left edge.
// - Phone: a full-bleed snap carousel of arch-top photos with dots; tablet: the same carousel with
//   slides min(62svh, 640px) tall, centred. Tapping a photo opens the zoom gallery.
// The first photo is the route's LCP image: it renders eagerly with SIZES.pieceMain, the sizes the
// route file preloads it with, in both layouts.
// Arriving from a piece card (design 7.2 moment 7), the first photo mounts hidden over the card's
// photo as an underlay, measures itself and lands the flying clone, then shows.

interface GalleryProps {
  piece: Piece;
  /** The collection's name, for the laptop's vertical label. */
  label?: string;
  /** Opens the zoom gallery at photo `index`. */
  onZoom(index: number): void;
  /** The first sign the zoom gallery may be wanted, to fetch its chunk. */
  onIntent?(): void;
}

type Arrival = ReturnType<typeof useHandoffArrival>;

/** The first photo's props for the handoff. */
function arrivalProps(arrival: Arrival) {
  return { boxRef: arrival.boxRef, underlay: arrival.underlay };
}

export function Gallery({ piece, label, onZoom, onIntent }: GalleryProps) {
  const laptop = useMediaQuery(LAPTOP);
  const arrival = useHandoffArrival(piece.code);
  return laptop ? (
    <Stage piece={piece} label={label} onZoom={onZoom} onIntent={onIntent} arrival={arrival} />
  ) : (
    <Rail piece={piece} onZoom={onZoom} onIntent={onIntent} arrival={arrival} />
  );
}

function Stage({ piece, label, onZoom, onIntent, arrival }: GalleryProps & { arrival: Arrival }) {
  const [index, setIndex] = useState(0);
  const photos = piece.photos;
  const n = photos.length;
  const current = photos[Math.min(index, n - 1)];

  return (
    <div className="piece-stage-col" onPointerEnter={onIntent}>
      {label && (
        <span aria-hidden="true" className="piece-stage-label t-label">
          {label}
        </span>
      )}
      <div className="piece-stage" data-thumbs={n > 1 || undefined}>
        <span aria-hidden="true" className="piece-stage-glow" />
        <Kolam size={560} tone="ink" className="piece-stage-kolam" />
        <div className="framed-tight relative">
          <div className="relative">
            <Arch variant="frame" tone="ink" inset={1} className="framed-arch" />
            <Loupe photo={current} onOpen={() => onZoom(index)} className="piece-stage-photos">
              {photos.map((p, i) => (
                <span key={p.src} className="piece-stage-photo" data-current={i === index || undefined} aria-hidden={i === index ? undefined : true}>
                  <Picture
                    photo={p}
                    sizes={SIZES.pieceMain}
                    priority={i === 0}
                    className={cx("arch block aspect-[4/5] w-full", i === 0 && "handoff-target", i === 0 && arrival.hidden && "is-arriving")}
                    {...(i === 0 ? arrivalProps(arrival) : {})}
                  />
                </span>
              ))}
            </Loupe>
            <IconButton tone="photo" label={copy.gallery.zoom} className="piece-zoom-btn" onClick={() => onZoom(index)} onFocus={onIntent}>
              <IconZoomIn size={22} />
            </IconButton>
          </div>
        </div>
        {n > 1 && (
          <ul className="piece-thumbs">
            {photos.map((p, i) => (
              <li key={p.src}>
                <button
                  type="button"
                  className="piece-thumb"
                  aria-pressed={i === index}
                  aria-label={fill(copy.gallery.showPhoto, { i: i + 1, n })}
                  onClick={() => setIndex(i)}
                >
                  {/* The button's name says which photo; the thumbnail repeats the main photo for the eye. */}
                  <span aria-hidden="true" className="block h-full w-full">
                    <Picture photo={p} sizes={SIZES.thumb} alt="" className="block h-full w-full" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Rail({ piece, onZoom, onIntent, arrival }: GalleryProps & { arrival: Arrival }) {
  const photos = piece.photos;
  const n = photos.length;
  const rail = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  // The dots follow the snapped slide.
  useEffect(() => {
    const el = rail.current;
    if (!el || n < 2) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      const first = el.firstElementChild as HTMLElement | null;
      if (!first) return;
      const step = first.offsetWidth + (parseFloat(getComputedStyle(el).columnGap) || 0);
      setIndex(Math.max(0, Math.min(n - 1, Math.round(el.scrollLeft / step))));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [n]);

  const region = n > 1 ? { role: "region", "aria-label": fill(copy.gallery.label, { name: piece.name }), tabIndex: 0 } : {};

  return (
    <div className="piece-rail-wrap" onTouchStart={onIntent} onPointerEnter={onIntent}>
      <div ref={rail} className="piece-rail" {...region}>
        {photos.map((p, i) => (
          <div key={p.src} className="piece-rail-slide">
            <button
              type="button"
              className="piece-rail-photo"
              aria-label={`${p.alt}. ${fill(copy.gallery.zoomPhoto, { i: i + 1, n })}`}
              onClick={() => onZoom(i)}
            >
              <Picture
                photo={p}
                sizes={SIZES.pieceMain}
                priority={i === 0}
                className={cx("arch block aspect-[4/5] w-full", i === 0 && "handoff-target", i === 0 && arrival.hidden && "is-arriving")}
                {...(i === 0 ? arrivalProps(arrival) : {})}
              />
              <span aria-hidden="true" className="piece-rail-hint">
                <IconZoomIn size={18} />
              </span>
            </button>
          </div>
        ))}
      </div>
      {n > 1 && (
        <div aria-hidden="true" className="piece-dots">
          {photos.map((p, i) => (
            <span key={p.src} className="piece-dot" data-current={i === index || undefined} />
          ))}
        </div>
      )}
    </div>
  );
}
