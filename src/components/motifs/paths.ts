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

/** The same doorway without its base line, for an arch that stands alone. */
export function archOpenPath(w: number, h: number): string {
  const r = r2(w / 2);
  return `M0 ${r2(h)} V${r} A${r} ${r} 0 0 1 ${r2(w)} ${r} V${r2(h)}`;
}

/**
 * The thinner inner line of the doorway: the jambs `d` in from each side and the arch `d` below the
 * outer one, sharing its centre, down to the same base.
 */
export function archInsetPath(w: number, h: number, d: number): string {
  const r = w / 2;
  const ri = r2(r - d);
  return `M${r2(d)} ${r2(h)} V${r2(r)} A${ri} ${ri} 0 0 1 ${r2(w - d)} ${r2(r)} V${r2(h)}`;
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

// Kolam (design 1.5): a sikku kolam on a 5×5 dot grid, drawn as one continuous loop.
//
// The line runs on diagonals between the midpoints of the cell edges around each dot. At every
// midpoint it either crosses straight over, or turns back where a "mirror" sits on that edge; the
// grid's border always turns it back. Without mirrors a 5×5 grid gives 5 separate loops. These
// eight mirrors, a pinwheel with fourfold symmetry, join them into one. Each turn is a quarter
// circle around its dot, so the loops around the border dots read round, as a hand-drawn kolam does.

const KOLAM_N = 5;
const KOLAM_STEP = 6; // half the dot spacing, in viewBox units
const KOLAM_MIRRORS = new Set(["4,1", "9,4", "6,9", "1,6", "4,7", "3,4", "6,3", "7,6"]);
/** A cubic handle of 0.552 × the half-diagonal draws a quarter circle. */
const KOLAM_ARC = 0.552;

/** The viewBox is 60×60: dots 12 units apart, with room for the loops around the border dots. */
export const KOLAM_SIZE = 60;

/** Dot centres, row by row. */
export const KOLAM_DOTS: ReadonlyArray<readonly [number, number]> = Array.from({ length: KOLAM_N * KOLAM_N }, (_, i) => [
  (2 * (i % KOLAM_N) + 1) * KOLAM_STEP,
  (2 * Math.floor(i / KOLAM_N) + 1) * KOLAM_STEP,
]);

function kolamLoop(): Array<[number, number]> {
  const edge = 2 * KOLAM_N;
  let x = 0;
  let y = 1;
  let dx = 1;
  let dy = 1;
  const start = `${x},${y},${dx},${dy}`;
  const points: Array<[number, number]> = [];
  for (let guard = 0; guard < 400; guard++) {
    points.push([x, y]);
    x += dx;
    y += dy;
    if (x % 2 === 0) {
      if (x === 0 || x === edge || KOLAM_MIRRORS.has(`${x},${y}`)) dx = -dx;
    } else if (y === 0 || y === edge || KOLAM_MIRRORS.has(`${x},${y}`)) {
      dy = -dy;
    }
    if (`${x},${y},${dx},${dy}` === start) break;
  }
  return points;
}

function kolamPathData(): string {
  const pts = kolamLoop();
  const n = pts.length;
  const s = (v: number) => r2(v * KOLAM_STEP);
  const mid = (a: [number, number], b: [number, number]): [number, number] => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let d = "";
  for (let k = 0; k < n; k++) {
    const before = pts[(k - 1 + n) % n];
    const at = pts[k];
    const after = pts[(k + 1) % n];
    const a = mid(before, at);
    const b = mid(at, after);
    if (k === 0) d += `M${s(a[0])} ${s(a[1])}`;
    const straight = at[0] - before[0] === after[0] - at[0] && at[1] - before[1] === after[1] - at[1];
    if (straight) {
      d += `L${s(b[0])} ${s(b[1])}`;
    } else {
      const c1x = a[0] + (at[0] - a[0]) * KOLAM_ARC;
      const c1y = a[1] + (at[1] - a[1]) * KOLAM_ARC;
      const c2x = b[0] + (at[0] - b[0]) * KOLAM_ARC;
      const c2y = b[1] + (at[1] - b[1]) * KOLAM_ARC;
      d += `C${s(c1x)} ${s(c1y)} ${s(c2x)} ${s(c2y)} ${s(b[0])} ${s(b[1])}`;
    }
  }
  return `${d}Z`;
}

/** The kolam's single closed line, in the 60×60 viewBox. */
export const KOLAM_PATH = kolamPathData();

// Mango (paisley), in a 24×24 viewBox: the outline, an inner line that follows it, a curled tip and
// a dot in the bulb (design 1.5).

export const MANGO_OUTLINE =
  "M17.8 2.2C20.6 5.6 20.9 10.6 19 14.6C17.2 18.6 13.9 21.4 10.4 21.4C6.4 21.4 3.6 18.4 3.8 14.6C4 10.8 7 8.6 10.4 8.2C13.6 7.8 16.2 6.4 17.8 2.2Z";
export const MANGO_INNER = "M17.7 7.8C18.3 10.7 17.9 13.6 16.6 15.8C15 18.4 12.8 19.6 10.4 19.6C7.6 19.6 5.6 17.6 5.7 14.9C5.8 12.4 7.6 10.6 10 10.2";
export const MANGO_CURL = "M17.8 2.2C15.9 2.2 14.6 3.9 15.3 5.4C15.9 6.6 17.6 6.3 17.7 5";
export const MANGO_DOT: readonly [number, number, number] = [10.6, 14.8, 1.3];

// KasuCoin, in a 48×48 viewBox: outer ring, a ring of 24 dots and an eight-petal lotus (design 1.5).

export const COIN_SIZE = 48;
export const COIN_RINGS = [22.5, 19.4] as const;
/** The 24 dots of the inner ring: centre x, centre y. */
export const COIN_DOTS: ReadonlyArray<readonly [number, number]> = Array.from({ length: 24 }, (_, i) => {
  const a = (i / 24) * Math.PI * 2;
  return [r2(24 + 16.4 * Math.sin(a)), r2(24 - 16.4 * Math.cos(a))];
});
/** One lotus petal pointing up from the centre; the component rotates it eight times. */
export const COIN_PETAL = "M24 20.6C21.6 18.4 21.7 14.6 24 12C26.3 14.6 26.4 18.4 24 20.6Z";
export const COIN_HEART = 2.2;

// TempleBorder tile (design 1.5): one stepped triangle of a woven saree border, 24×12, on
// half-pixel coordinates so a 1px stroke stays crisp.
export const TEMPLE_STEP_TILE = "M0 11.5H2.5V9.5H5.5V7.5H8.5V5.5H10.5V3.5H13.5V5.5H15.5V7.5H18.5V9.5H21.5V11.5H24";
