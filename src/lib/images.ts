// Image `sizes` per context (design 5.5, 10.1). The pages step preloads each route's first photo
// with the srcset and sizes its <img> renders with. If the two differ, the browser downloads the
// photo twice, so the page and the build both read these constants. Pure: the build imports it.

export const SIZES = {
  /** The home hero window. */
  hero: "(min-width: 1024px) 40vw, (min-width: 768px) 56vw, 74vw",
  /** The piece page's main photo. */
  pieceMain: "(min-width: 1024px) 46vw, 100vw",
  /** The header cover on collection, occasion and look pages. */
  headerCover: "(min-width: 1024px) 34vw, 100vw",
  /** Piece cards in a grid. */
  grid: "(min-width: 1024px) 23vw, (min-width: 768px) 30vw, 46vw",
  /** Collection cards. */
  collectionCard: "(min-width: 1024px) 30vw, (min-width: 768px) 45vw, 90vw",
  /** The Collections index lookbook: 7-column and 5-column cards on laptops, two per row on tablets. */
  lookbookWide: "(min-width: 1024px) 51vw, (min-width: 768px) 45vw, 90vw",
  lookbookNarrow: "(min-width: 1024px) 36vw, (min-width: 768px) 45vw, 90vw",
  /** The "Other collections" row. */
  compactCard: "(min-width: 1024px) 200px, 160px",
  /** Look cards in the looks pattern. */
  lookCard: "(min-width: 1024px) 28vw, (min-width: 768px) 45vw, 90vw",
  /** The arch photo in an occasion's band on the Occasions index. */
  band: "(min-width: 1024px) 24vw, 64vw",
  /** The home picker's occasion cards: 200px on laptops, 168px on tablets, 136px on phones. */
  occasionCard: "(min-width: 1024px) 200px, (min-width: 768px) 168px, 136px",
  /** The home runway's covers (design 10.1), with room for the parallax overscan. */
  runway: "(min-width: 1024px) 34vw, (min-width: 768px) 44vw, 80vw",
  /** The laptop Collections menu and the menu sheet: 96px arch thumbnails, so the 240w variant. */
  menuThumb: "96px",
  /** Thumbnails in the bag. */
  thumb: "72px",
} as const;
