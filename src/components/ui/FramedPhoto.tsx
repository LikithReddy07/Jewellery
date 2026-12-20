import type { Photo } from "../../config/content.types";
import { Arch } from "../motifs/Arch";
import { Picture } from "./Picture";

// A 4:5 arch-top photo inside the gold doorway frame (design 1.1 rule 4, 1.5 Arch "frame"): the
// hero window, header covers, the piece page's main photo. The frame's arch is concentric with the
// photo's, a set gap outside it, and its kalasam rises above the photo. That overhang is reserved
// as padding (.framed-*), so the finial never runs into the header or the content above.

interface FramedPhotoProps {
  photo: Photo;
  sizes: string;
  priority?: boolean;
  /** Dark grounds get gold metal; light grounds get the deepest metal stop (gold-1). */
  tone?: "dark" | "light";
  /** "wide" leaves about 5% of the width between photo and frame, "tight" about 2%. */
  gap?: "wide" | "tight";
  /** Width and placement of the whole frame. */
  className?: string;
}

export function FramedPhoto({ photo, sizes, priority = false, tone = "dark", gap = "wide", className }: FramedPhotoProps) {
  return (
    <div className={className}>
      <div className={gap === "wide" ? "framed-wide" : "framed-tight"}>
        <div className="relative">
          {/* The inner line runs about halfway between the outer line and the photo. */}
          <Arch variant="frame" tone={tone === "dark" ? "gold" : "ink"} inset={gap === "wide" ? 2.4 : 1} className="framed-arch" />
          <Picture photo={photo} sizes={sizes} priority={priority} tone={tone} className="arch block aspect-[4/5] w-full" />
        </div>
      </div>
    </div>
  );
}
