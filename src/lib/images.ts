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
} as const;
