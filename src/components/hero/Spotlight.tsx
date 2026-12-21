import type { CSSProperties } from "react";
import { m, useTransform } from "framer-motion";
import type { HeroGeometry, Lamp } from "./useLamp";

// The lamp's light (design 7.2 moment 1, layers 3 and 4), over the photo and under the type.
// - The darkness is one 200×200 element whose radial gradient is clear in the middle and 84% noir
//   beyond, moved to the lamp and scaled by K = 2 × hypot(heroW, heroH) / 200, so it covers the
//   hero from any lamp point while its texture stays 200px (a hero-sized layer would cost far more
//   on a 3× phone). Its stops (--core, --mid, --edge) are radii in px divided by K, as percentages
//   of its 100px half-width, written on resize only.
// - The bloom, a soft gold glow 1.4 × core wide, shares the lamp's position.
// Only transform animates. Calm mode keeps the light still on the photo, a little less dark.

const HALF = 100; // half the 200px texture

export function Spotlight({ lamp, geo, calm }: { lamp: Lamp; geo: HeroGeometry; calm: boolean }) {
  const x = useTransform(lamp.x, (v) => v - HALF);
  const y = useTransform(lamp.y, (v) => v - HALF);
  const k = (2 * Math.hypot(geo.w, geo.h)) / (2 * HALF);
  const stop = (px: number) => `${((px / k) * 100) / HALF}%`;
  const stops = {
    "--core": stop(geo.core),
    "--mid": stop(geo.core * 2),
    "--edge": stop(geo.core * 3.4),
  } as CSSProperties;
  return (
    <>
      <m.div aria-hidden="true" className="lamp-dark" data-calm={calm || undefined} style={{ x, y, scale: k, ...stops }} />
      <m.div aria-hidden="true" className="lamp-bloom" style={{ x, y, scale: (1.4 * geo.core) / HALF }} />
    </>
  );
}
