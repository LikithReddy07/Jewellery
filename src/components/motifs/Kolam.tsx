import { KOLAM_DOTS, KOLAM_PATH, KOLAM_SIZE } from "./paths";
import { decorative, dotFillFor, strokeFor, strokeWidthFor, type MotifProps } from "./tone";

/** A sikku kolam: 5×5 dots and one continuous looping line around them (design 1.5). */
export function Kolam({ size = 60, className, tone = "gold" }: MotifProps) {
  return (
    <svg {...decorative} viewBox={`0 0 ${KOLAM_SIZE} ${KOLAM_SIZE}`} width={size} height={size} className={className} fill="none">
      <path
        d={KOLAM_PATH}
        {...strokeFor(tone)}
        strokeWidth={strokeWidthFor(size)}
        vectorEffect="non-scaling-stroke"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {KOLAM_DOTS.map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={1.5} {...dotFillFor(tone)} />
      ))}
    </svg>
  );
}
