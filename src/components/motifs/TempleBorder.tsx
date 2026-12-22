import { useId } from "react";
import { cx } from "../../lib/cx";
import { TEMPLE_STEP_TILE } from "./paths";
import { decorative, strokeFor, type MotifTone } from "./tone";

/**
 * The rhythm of a woven saree border (design 1.5): a 24px band of stepped triangles, an SVG
 * pattern, between two CSS hairlines. The hairlines are elements, because a gradient in
 * objectBoundingBox units paints nothing on a line with zero height.
 */
export function TempleBorder({ className, tone = "gold" }: { className?: string; tone?: MotifTone }) {
  const id = `kn-temple-${useId().replace(/:/g, "")}`;
  const hairline = tone === "ink" ? "hairline-ink" : "hairline-gold";
  return (
    <div aria-hidden="true" className={cx("flex flex-col gap-[5px]", className)}>
      <span className={hairline} />
      <svg {...decorative} className="block h-3 w-full" fill="none">
        <defs>
          <pattern id={id} width="24" height="12" patternUnits="userSpaceOnUse">
            <path d={TEMPLE_STEP_TILE} {...strokeFor(tone)} strokeWidth={1} />
          </pattern>
        </defs>
        <rect width="100%" height="12" fill={`url(#${id})`} />
      </svg>
      <span className={hairline} />
    </div>
  );
}
