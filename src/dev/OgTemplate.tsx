import { useEffect, useMemo, type CSSProperties } from "react";
import { site } from "../config/catalog";
import { GoldDefs } from "../components/motifs/GoldDefs";
import { archPath } from "../components/motifs/paths";
import { TempleBorder } from "../components/motifs/TempleBorder";
import { GOLD_BEAD_ID, GOLD_GRADIENT_ID } from "../components/motifs/tone";
import { copy } from "../lib/copy";

// DEV-only link-preview base, rendered alone at 1200×630 for ?og=template (design 5.4, 1.10 OG
// image). npm run og-base screenshots it into content/brand/og-base.png, and the build composites
// each route's photo into the empty window. A shrine triptych:
// - centre: the wordmark (brand.shortName ?? brand.name, review finding 6) in uppercase Display 500
//   48px with 0.24em tracking in --gold-text, centred on x = 600 with its cap top at y = 44; the
//   plain #140F0B arch window, 344×430 at (428, 140); a 9-dot kolam row centred at y = 608;
// - left panel, x 72–262: the kicker, then brand.tagline in Display italic (28px up to 48
//   characters, else 22px, at most 5 lines);
// - right panel, x 938–1128: service.city in Display 500 30px (22px when wider than 6.3em), the
//   delivery line, a 160px TempleBorder and "Book on WhatsApp".
// The photo and the wordmark stay inside the centre 630×630 square (x 285–915) that WhatsApp crops
// for square thumbnails; the side text sits wholly outside it. main.tsx mounts this only once the
// three faces have loaded, and it marks <html data-og-ready="1"> after its first paint.
// Inline styles only (design 3.1), so nothing here reaches the production CSS.

const W = 1200;
const H = 630;
const WINDOW = { left: 428, top: 140, width: 344, height: 430 };
const WORDMARK = { size: 48, capTop: 44 };
const KOLAM = { y: 608, dots: 9, step: 18 };
const PANEL_WIDTH = 190;
const DISPLAY = '"Temple Display", Georgia, serif';
const SANS = '"Temple Sans", system-ui, sans-serif';

/**
 * Words in the image that aren't content: the left panel's kicker ("One-gram gold · on rent", set
 * as two lines, because the 190px panel never fits it on one at 15px and a wrap would strand the
 * "·") and the right panel's delivery line.
 */
const KICKER = ["One-gram gold", "on rent"];
const DELIVERY = "Delivered to your door";

/**
 * How far below the top of its line box the cap top of `font` sits, at this line height: the
 * baseline sits half the leading plus the ascent down, and the cap height rises from it.
 */
function capOffset(font: string, lineHeight: number): number {
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return 0;
  ctx.font = font;
  const m = ctx.measureText("H");
  const ascent = m.fontBoundingBoxAscent;
  const baseline = (lineHeight - (ascent + m.fontBoundingBoxDescent)) / 2 + ascent;
  return baseline - m.actualBoundingBoxAscent;
}

/** A pulli kolam border: dots with one line looping over and under them, as under the hero window. */
function kolamRow(dots: number, step: number): string {
  const lift = step * 0.58;
  let d = "M0 0";
  for (let i = 0; i < dots - 1; i++) {
    const x = i * step;
    const y = i % 2 === 0 ? -lift : lift;
    d += ` C${x + step / 4} ${y} ${x + (3 * step) / 4} ${y} ${x + step} 0`;
  }
  return d;
}

const label = (color: string): CSSProperties => ({
  font: `650 15px/1.35 ${SANS}`,
  letterSpacing: "0.16em",
  // CSS tracking follows the last letter too; this evens it out, so centred lines are centred.
  paddingLeft: "0.16em",
  textTransform: "uppercase",
  color,
});

const panel = (left: number): CSSProperties => ({
  position: "absolute",
  left,
  top: 0,
  width: PANEL_WIDTH,
  height: H,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  textAlign: "center",
});

export function OgTemplate() {
  const font = `500 ${WORDMARK.size}px ${DISPLAY}`;
  const wordmarkTop = useMemo(() => WORDMARK.capTop - capOffset(font, WORDMARK.size), [font]);
  const tagline = site.brand.tagline;
  const taglineSize = [...tagline].length <= 48 ? 28 : 22;
  const kolamWidth = (KOLAM.dots - 1) * KOLAM.step;

  useEffect(() => {
    document.title = "OG template";
    const frame = requestAnimationFrame(() => document.documentElement.setAttribute("data-og-ready", "1"));
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div
      data-og-template=""
      style={{
        position: "fixed",
        left: 0,
        top: 0,
        width: W,
        height: H,
        overflow: "hidden",
        backgroundColor: "#0D0A08",
        backgroundImage: "var(--grain-light), radial-gradient(farthest-corner at 50% 50%, #2A1A12 0%, #0D0A08 100%)",
        backgroundSize: "240px 240px, 100% 100%",
        color: "#F7F1E6",
      }}
    >
      <GoldDefs />

      {/* Centre: the wordmark, the empty window and the kolam row. */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: wordmarkTop,
          width: W,
          boxSizing: "border-box",
          // The tracking follows the last letter too; this evens it out, so the letters centre on x = 600.
          paddingLeft: "0.24em",
          fontFamily: DISPLAY,
          fontWeight: 500,
          fontSize: WORDMARK.size,
          lineHeight: `${WORDMARK.size}px`,
          letterSpacing: "0.24em",
          textTransform: "uppercase",
          textAlign: "center",
          whiteSpace: "nowrap",
        }}
      >
        <span style={{ backgroundImage: "var(--gold-text)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>
          {site.wordmark}
        </span>
      </div>
      <svg
        aria-hidden="true"
        width={WINDOW.width}
        height={WINDOW.height}
        viewBox={`0 0 ${WINDOW.width} ${WINDOW.height}`}
        style={{ position: "absolute", left: WINDOW.left, top: WINDOW.top }}
      >
        <path d={archPath(WINDOW.width, WINDOW.height)} fill="#140F0B" />
      </svg>
      <svg
        aria-hidden="true"
        width={kolamWidth + 12}
        height={28}
        viewBox={`-6 -14 ${kolamWidth + 12} 28`}
        fill="none"
        style={{ position: "absolute", left: W / 2 - kolamWidth / 2 - 6, top: KOLAM.y - 14 }}
      >
        <path d={kolamRow(KOLAM.dots, KOLAM.step)} stroke={`url(#${GOLD_GRADIENT_ID})`} strokeWidth={1} strokeLinecap="round" strokeOpacity={0.8} />
        {Array.from({ length: KOLAM.dots }, (_, i) => (
          <circle key={i} cx={i * KOLAM.step} cy={0} r={2.2} fill={`url(#${GOLD_BEAD_ID})`} />
        ))}
      </svg>

      {/* Left panel: what it is. */}
      <div style={panel(72)}>
        <div style={label("#CDBFA9")}>
          {KICKER.map((line) => (
            <div key={line}>{line}</div>
          ))}
        </div>
        <div
          style={{
            marginTop: 18,
            font: `italic 500 ${taglineSize}px/1.18 ${DISPLAY}`,
            color: "#F7F1E6",
            textWrap: "balance",
            display: "-webkit-box",
            WebkitBoxOrient: "vertical",
            WebkitLineClamp: 5,
            overflow: "hidden",
          }}
        >
          {tagline}
        </div>
      </div>

      {/* Right panel: where, and how to book. */}
      <div style={panel(938)}>
        {/* Words wrap inside the panel, never mid-word. One word too long even at 22px
            ("Thiruvananthapuram" is 217px) overflows both sides evenly, which keeps it clear of
            the centre square (the panel's centre, x = 1033, is 118px from its edge). */}
        <div style={{ font: `500 ${site.ogCitySmall ? 22 : 30}px/1.1 ${DISPLAY}`, color: "#F7F1E6" }}>{site.service.city}</div>
        {site.service.delivery && <div style={{ marginTop: 10, font: `500 16px/1.4 ${SANS}`, color: "#CDBFA9" }}>{DELIVERY}</div>}
        <div style={{ width: 160, marginTop: 22 }}>
          <TempleBorder />
        </div>
        <div style={{ ...label("#D9B866"), marginTop: 22 }}>{copy.piece.book}</div>
      </div>
    </div>
  );
}
