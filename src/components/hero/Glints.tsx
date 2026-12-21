import type { CSSProperties } from "react";
import { m, useTransform } from "framer-motion";
import type { HeroGeometry, Lamp } from "./useLamp";

// Glints (design 7.2 moment 1, layer 5): four-point stars on the photo that catch the lamp. Each
// one's opacity is 1 under the lamp and falls to 0 at 1.2 × the lit radius, and an inner star
// twinkles on a CSS loop (scale and a 45° turn, 1.6–2.4s, staggered, paused offscreen). The points
// are home.glints, or the defaults below, as fractions of the photo box. Every point shows on
// laptops (up to 12, review finding 27) and the first four below 1024px (LampHero picks them).

/** A star's size in px and its twinkle's period, varied by index so no two pulse together. */
const SIZES = [16, 12, 18, 14, 13, 17, 12, 15, 14, 18, 13, 16];
const PERIODS = [2.0, 1.6, 2.3, 1.8, 2.4, 1.7, 2.1, 1.9, 2.2, 1.6, 2.4, 1.8];

function Glint({ lamp, geo, at, index }: { lamp: Lamp; geo: HeroGeometry; at: readonly [number, number]; index: number }) {
  const gx = geo.px + at[0] * geo.pw;
  const gy = geo.py + at[1] * geo.ph;
  const reach = 1.2 * geo.core;
  const opacity = useTransform([lamp.x, lamp.y], ([x, y]: number[]) => Math.max(0, Math.min(1, 1 - Math.hypot(x - gx, y - gy) / reach)));
  const size = SIZES[index % SIZES.length];
  const style = {
    left: `${at[0] * 100}%`,
    top: `${at[1] * 100}%`,
    width: size,
    height: size,
    opacity,
  };
  const twinkle = { animationDuration: `${PERIODS[index % PERIODS.length]}s`, animationDelay: `${-index * 0.37}s` } as CSSProperties;
  return (
    <m.span className="glint" style={style}>
      <span className="glint-twinkle" style={twinkle}>
        <svg viewBox="0 0 24 24" width="100%" height="100%" focusable="false">
          <path d="M12 0C12.8 7.6 16.4 11.2 24 12C16.4 12.8 12.8 16.4 12 24C11.2 16.4 7.6 12.8 0 12C7.6 11.2 11.2 7.6 12 0Z" />
        </svg>
      </span>
    </m.span>
  );
}

export function Glints({ lamp, geo, points }: { lamp: Lamp; geo: HeroGeometry; points: ReadonlyArray<readonly [number, number]> }) {
  return (
    <div aria-hidden="true" className="glints" style={{ left: geo.px, top: geo.py, width: geo.pw, height: geo.ph }}>
      {points.map((at, i) => (
        <Glint key={`${at[0]}-${at[1]}`} lamp={lamp} geo={geo} at={at} index={i} />
      ))}
    </div>
  );
}
