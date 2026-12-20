import { COIN_DOTS, COIN_HEART, COIN_PETAL, COIN_RINGS, COIN_SIZE } from "./paths";
import { decorative, dotFillFor, strokeFor, strokeWidthFor, type MotifProps } from "./tone";

const PETALS = [0, 45, 90, 135, 180, 225, 270, 315];

/**
 * The kasu coin: an outer ring, a ring of 24 dots and an eight-petal lotus (design 1.5). Below
 * 28px the dot ring would blur into mush, so it is left out.
 */
export function KasuCoin({ size = 24, className, tone = "gold" }: MotifProps) {
  const paint = strokeFor(tone);
  const width = strokeWidthFor(size);
  const line = { ...paint, strokeWidth: width, vectorEffect: "non-scaling-stroke" } as const;
  const c = COIN_SIZE / 2;
  return (
    <svg {...decorative} viewBox={`0 0 ${COIN_SIZE} ${COIN_SIZE}`} width={size} height={size} className={className} fill="none" strokeLinejoin="round">
      <circle cx={c} cy={c} r={COIN_RINGS[0]} {...line} />
      <circle cx={c} cy={c} r={COIN_RINGS[1]} {...line} strokeOpacity={(paint.strokeOpacity ?? 1) * 0.7} />
      {size >= 28 && COIN_DOTS.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={0.85} {...dotFillFor(tone)} />)}
      {PETALS.map((deg) => (
        <path key={deg} d={COIN_PETAL} transform={`rotate(${deg} ${c} ${c})`} {...line} />
      ))}
      <circle cx={c} cy={c} r={COIN_HEART} {...dotFillFor(tone)} />
    </svg>
  );
}
