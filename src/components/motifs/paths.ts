// Path data for the motifs (design 1.5). Pure and DOM-free, so the build plugin draws the same
// arch and finial for the link-preview images (design 5.4) as the Arch component draws on the page.

/** Two decimals: finer than a device pixel at every size a motif is drawn. */
const r2 = (n: number): number => Math.round(n * 100) / 100;

/**
 * A temple doorway in a w×h box: two straight jambs under a semicircle of radius w/2, closed along
 * the base. Filled, it masks a photo to the window; stroked, it is a frame line.
 */
export function archPath(w: number, h: number): string {
  const r = r2(w / 2);
  return `M0 ${r2(h)} V${r} A${r} ${r} 0 0 1 ${r2(w)} ${r} V${r2(h)} Z`;
}

/**
 * The kalasam finial: a pointed tip over a round pot on a two-step base, `height` tall and a little
 * narrower than that. Centred on x = 0, from the tip at y = 0 to the base at y = height, which sits
 * on an arch's apex. It is one path, so a gold gradient in objectBoundingBox units always has a box
 * with real width and height to paint (design 1.5). Same drawing as the placeholder art.
 */
export function kalasamPath(height: number): string {
  const s = height / 63; // drawn on a 63-unit grid
  const x = (n: number) => r2(n * s);
  const p = (px: number, py: number) => `${x(px)} ${x(py)}`;
  return [
    `M${p(-30, 63)} H${x(30)}`,
    `M${p(-20, 54)} H${x(20)}`,
    `M${p(-14, 54)} C${p(-22, 42)} ${p(-16, 27)} ${p(0, 27)} C${p(16, 27)} ${p(22, 42)} ${p(14, 54)}`,
    `M${p(-9, 27)} C${p(-6, 21)} ${p(-3, 18)} ${p(0, 11)} C${p(3, 18)} ${p(6, 21)} ${p(9, 27)}`,
    `M${p(0, 11)} V0`,
  ].join(" ");
}
