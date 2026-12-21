import { useLayoutEffect, useRef, useState, type Ref } from "react";
import type { Photo } from "../../config/content.types";
import { cx } from "../../lib/cx";
import { useCalmMotion } from "../../lib/motion";
import { Arch } from "../motifs/Arch";
import { Kolam } from "../motifs/Kolam";

// Every content photo (design 9.4, 10.1). The <img> always carries the master's width and height
// inside the box the caller sizes, so nothing shifts while it loads. Below-the-fold photos are lazy
// and fade in on load; `priority` photos (the route's preloaded LCP image) load eagerly with
// fetchpriority="high" and show at once. A photo that fails to load shows placeholder art behind
// its alt text.

interface PictureProps {
  photo: Photo;
  /** The `sizes` for this context, from SIZES in src/lib/images.ts. */
  sizes: string;
  priority?: boolean;
  /** The ground under the photo while it loads, and the placeholder art's colours. */
  tone?: "light" | "dark";
  /** Classes for the box: its size, aspect ratio and shape (for example "arch"). */
  className?: string;
  /** "" for a photo that only repeats what nearby text says. */
  alt?: string;
  /** The box (the element that carries className), for callers that measure it. */
  boxRef?: Ref<HTMLSpanElement>;
  /**
   * An already-loaded copy of the photo painted under it (the card-to-page handoff, design 7.2
   * moment 7), so the box has pixels before its own size of the photo arrives.
   */
  underlay?: string | null;
}

type State = "loading" | "loaded" | "error";

export function Picture({ photo, sizes, priority = false, tone = "light", className, alt, boxRef, underlay = null }: PictureProps) {
  const calm = useCalmMotion();
  const img = useRef<HTMLImageElement>(null);
  const [state, setState] = useState<State>(priority ? "loaded" : "loading");

  // A cached photo can finish before React attaches onLoad; check once on mount.
  useLayoutEffect(() => {
    const el = img.current;
    if (el && el.complete && el.naturalWidth > 0) setState("loaded");
  }, []);

  // React 18.3 warns on the camelCase prop, so the lowercase attribute goes in by spread (design 10.1).
  const fetchPriority = priority ? { fetchpriority: "high" } : {};

  return (
    <span ref={boxRef} className={cx("picture", tone === "dark" ? "picture-dark" : "picture-light", className)} data-state={state} data-calm={calm || undefined}>
      {underlay && <img src={underlay} alt="" aria-hidden="true" decoding="sync" draggable={false} className="picture-underlay" />}
      {state === "error" && (
        <span className="picture-fallback" aria-hidden="true">
          <Kolam size={72} tone={tone === "dark" ? "gold" : "ink"} className="opacity-25" />
          <Arch size={56} tone={tone === "dark" ? "gold" : "ink"} className="absolute bottom-[14%] opacity-70" />
          <span className="picture-fallback-text">{alt ?? photo.alt}</span>
        </span>
      )}
      <img
        ref={img}
        src={photo.src}
        srcSet={photo.srcSet}
        sizes={sizes}
        width={photo.width}
        height={photo.height}
        alt={alt ?? photo.alt}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        draggable={false}
        onLoad={() => setState("loaded")}
        onError={() => setState("error")}
        {...fetchPriority}
      />
    </span>
  );
}
