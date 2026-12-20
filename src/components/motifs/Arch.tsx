import { archInsetPath, archOpenPath, archPath, kalasamPath } from "./paths";
import { decorative, strokeFor, strokeWidthFor, type MotifProps } from "./tone";

// The arch, the signature silhouette (design 1.1 rule 4, 1.5): a temple doorway with straight
// jambs, a semicircular arch, a thinner inner line 6px inside, and a kalasam on the apex.

interface ArchProps extends MotifProps {
  /** "frame" closes the base, to sit around a photo; "outline" stands alone. */
  variant?: "outline" | "frame";
  /** Doorway height over width; 1.25 matches the 4:5 photo window. */
  ratio?: number;
  finial?: boolean;
  /** The inner line's inset in viewBox units (the doorway is 100 wide), for frames whose gap to the photo is known. */
  inset?: number;
}

const W = 100; // the doorway's width in viewBox units
const FINIAL = 20;
const MARGIN = 2;

/** Without `size` it fills its box's width (give it a width class) and keeps its proportions. */
export function Arch({ size, className, tone = "gold", variant = "outline", ratio = 1.25, finial = true, inset: insetUnits }: ArchProps) {
  const h = W * ratio;
  const top = finial ? FINIAL : 0;
  const vbW = W + 2 * MARGIN;
  const vbH = h + top + 2 * MARGIN;
  const width = strokeWidthFor(size);
  const paint = strokeFor(tone);
  // 6px between the two lines at the rendered size (4 units when the size is fluid).
  const inset = insetUnits ?? (size === undefined ? 4 : (6 * vbW) / size);
  const line = { ...paint, strokeWidth: width, vectorEffect: "non-scaling-stroke" } as const;
  return (
    <svg
      {...decorative}
      viewBox={`${-MARGIN} ${-top - MARGIN} ${vbW} ${vbH}`}
      width={size}
      height={size === undefined ? undefined : Math.round((size * vbH) / vbW)}
      className={className}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={variant === "frame" ? archPath(W, h) : archOpenPath(W, h)} {...line} />
      <path d={archInsetPath(W, h, inset)} {...line} strokeWidth={width * 0.75} strokeOpacity={(paint.strokeOpacity ?? 1) * 0.7} />
      {finial && <path d={kalasamPath(FINIAL)} transform={`translate(${W / 2} ${-FINIAL})`} {...line} />}
    </svg>
  );
}
