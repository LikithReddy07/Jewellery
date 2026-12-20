import { MANGO_CURL, MANGO_DOT, MANGO_INNER, MANGO_OUTLINE } from "./paths";
import { decorative, dotFillFor, strokeFor, strokeWidthFor, type MotifProps } from "./tone";

/** The mango (paisley): an outline, an inner line, a curled tip and a dot (design 1.5). */
export function Mango({ size = 24, className, tone = "gold" }: MotifProps) {
  const line = {
    ...strokeFor(tone),
    strokeWidth: strokeWidthFor(size),
    vectorEffect: "non-scaling-stroke",
    strokeLinecap: "round",
    strokeLinejoin: "round",
  } as const;
  return (
    <svg {...decorative} viewBox="0 0 24 24" width={size} height={size} className={className} fill="none">
      <path d={MANGO_OUTLINE} {...line} />
      <path d={MANGO_INNER} {...line} strokeOpacity={(line.strokeOpacity ?? 1) * 0.65} />
      <path d={MANGO_CURL} {...line} />
      <circle cx={MANGO_DOT[0]} cy={MANGO_DOT[1]} r={MANGO_DOT[2]} {...dotFillFor(tone)} />
    </svg>
  );
}
