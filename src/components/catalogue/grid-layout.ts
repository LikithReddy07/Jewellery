// Piece grid layout rules (design 1.10 Collection), shared by PieceGrid and the pages that choose
// its columns.

/** The story tile goes before pieces 3, 11, 19…, so it fills cells 3, 12, 21… and always has a piece after it. */
export const storyTileBefore = (i: number): boolean => i >= 2 && (i - 2) % 8 === 0;

/** How many story tiles a grid of `pieces` holds. */
export function storyTileCount(pieces: number): number {
  return pieces < 3 ? 0 : Math.floor((pieces - 3) / 8) + 1;
}

/**
 * Laptop columns: 4, or 3 for a page of 6 or fewer pieces, so a small set doesn't sit as one sparse
 * row. Counting the story tile as a cell, 4 and 7 cells fill rows of 4 better than rows of 3
 * (4 + 3 rather than 3 + 3 + 1), so those keep 4 columns. Pages pass the unfiltered counts, so the
 * columns don't change while filtering.
 */
export function gridColumns(pieces: number, tiles = 0): 3 | 4 {
  if (pieces > 6) return 4;
  const cells = pieces + tiles;
  return cells === 4 || cells === 7 ? 4 : 3;
}
