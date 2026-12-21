import { createPortal } from "react-dom";
import { m } from "framer-motion";
import { removeSpark, useSparks } from "../../lib/fly";
import { ease } from "../../lib/motion";
import { KasuCoin } from "../motifs/KasuCoin";
import { GOLD_BEAD_ID, GOLD_GRADIENT_ID } from "../motifs/tone";

// What the flight to the bag needs from React (design 7.2 moment 6). The clones themselves are
// WAAPI elements made by src/lib/fly.ts; this layer keeps the 40px coin they clone from the sticky
// bar, and draws the spark where a clone lands: 8 rays and 4 dots in gold metal, scale 0.3 → 1.2,
// rotate 0 → 25°, fading out over 450ms. The rays are thin diamonds, not lines, because the shared
// gradient paints nothing on a shape with no height or width (design 1.5).

const RAYS = [0, 45, 90, 135, 180, 225, 270, 315];
const DOTS = [22.5, 112.5, 202.5, 292.5];

export function FlyLayer() {
  const sparks = useSparks();
  const root = typeof document === "undefined" ? null : document.getElementById("overlay-root");
  if (!root) return null;
  return createPortal(
    <>
      <div hidden data-fly-coin="">
        <KasuCoin size={40} tone="gold" />
      </div>
      {sparks.map((s) => (
        <m.svg
          key={s.id}
          aria-hidden="true"
          focusable="false"
          className="fly-spark"
          viewBox="-30 -30 60 60"
          width={60}
          height={60}
          style={{ left: s.x, top: s.y }}
          initial={{ scale: 0.3, rotate: 0, opacity: 1 }}
          animate={{ scale: 1.2, rotate: 25, opacity: 0 }}
          transition={{ duration: 0.45, ease: ease.out }}
          onAnimationComplete={() => removeSpark(s.id)}
        >
          {RAYS.map((deg, i) => (
            <path key={deg} d={i % 2 === 0 ? "M0 -27L2 -15L0 -11L-2 -15Z" : "M0 -21L1.6 -14L0 -11L-1.6 -14Z"} transform={`rotate(${deg})`} fill={`url(#${GOLD_GRADIENT_ID})`} />
          ))}
          {DOTS.map((deg) => (
            <circle key={deg} cx={0} cy={-19} r={1.6} transform={`rotate(${deg})`} fill={`url(#${GOLD_BEAD_ID})`} />
          ))}
        </m.svg>
      ))}
    </>,
    root,
  );
}
