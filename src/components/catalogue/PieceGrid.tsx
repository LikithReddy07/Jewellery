import type { Piece } from "../../config/content.types";
import { cx } from "../../lib/cx";
import type { SaveResult } from "../../state/saved-store";
import { Arch } from "../motifs/Arch";
import { Mango } from "../motifs/Mango";
import { storyTileBefore } from "./grid-layout";
import { PieceCard } from "./PieceCard";

// The piece grid (design 1.10 Collection): 2 columns on phones (12px gaps), 3 on tablets, and 3
// or 4 on laptops (gridColumns in grid-layout.ts). On collection pages an editorial story tile
// takes grid cell 3 and then every ninth cell (3, 12, 21…), only while no filters are active; on
// phones it spans both columns.

interface PieceGridProps {
  pieces: readonly Piece[];
  /** The collection story for the story tile, or null for none. */
  story?: string | null;
  /** Laptop columns. */
  columns?: 3 | 4;
  tone?: "light" | "dark";
  /** Adding from an occasion or look page fills the bag's occasion (design 6.9). */
  occasion?: string;
  onToggleSaved?: (code: string, result: SaveResult) => void;
  label?: string;
  className?: string;
}

/**
 * The story's size inside the arch tile (768px and up). The longest story the schema allows (160
 * characters) fits the tile at 7.4cqi; the text's area grows with length × size², so a story of n
 * characters gets 7.4 × √(160 / n) cqi, and index.css clamps it to 14–30px.
 */
function storySize(story: string): string {
  return `${(7.4 * Math.sqrt(160 / Math.max(story.length, 40))).toFixed(2)}cqi`;
}

function StoryTile({ story }: { story: string }) {
  return (
    // The story also opens the page, so the tile repeats it for the eye only.
    <li aria-hidden="true" className="story-tile col-span-2 md:col-span-1">
      <div className="story-tile-panel" style={{ "--story-size": storySize(story) }}>
        <Arch tone="ink" finial={false} className="story-tile-arch" />
        <Mango size={30} tone="ink" />
        <p className="t-heading mt-s5 font-display italic text-ink [text-wrap:balance]">{story}</p>
      </div>
    </li>
  );
}

export function PieceGrid({ pieces, story = null, columns = 4, tone = "light", occasion, onToggleSaved, label, className }: PieceGridProps) {
  return (
    <ul
      aria-label={label}
      className={cx(
        "grid grid-cols-2 gap-x-s3 gap-y-s9 md:grid-cols-3 md:gap-x-s5 lg:gap-x-s6 lg:gap-y-s10",
        columns === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3",
        className,
      )}
    >
      {pieces.flatMap((p, i) => {
        const card = (
          <li key={p.code} data-card={p.code}>
            <PieceCard piece={p} tone={tone} occasion={occasion} onToggleSaved={onToggleSaved && ((result) => onToggleSaved(p.code, result))} />
          </li>
        );
        return story && storyTileBefore(i) ? [<StoryTile key={`story-${i}`} story={story} />, card] : [card];
      })}
    </ul>
  );
}
