import { useRef, useState, type ComponentType, type CSSProperties } from "react";
import { site } from "../../config/catalog";
import { copy } from "../../lib/copy";
import { SIZES } from "../../lib/images";
import { previewLampSweep, useCalmMotion } from "../../lib/motion";
import { LAPTOP, POINTER_FX, useMediaQuery } from "../../lib/useMediaQuery";
import { useOnScreen } from "../../lib/useOnScreen";
import { Magnetic } from "../cursor/Magnetic";
import { archInsetPath, archPath, kalasamPath } from "../motifs/paths";
import { GOLD_BEAD_ID, GOLD_GRADIENT_ID } from "../motifs/tone";
import { Button, ButtonLink } from "../ui/Button";
import { IconCalendar, IconRefund, IconSeal, IconWhatsApp, type IconProps } from "../ui/icons";
import { KeepHyphens } from "../ui/KeepHyphens";
import { Picture } from "../ui/Picture";
import { Glints } from "./Glints";
import { GoldDust } from "./GoldDust";
import { HeadlineReveal } from "./HeadlineReveal";
import { Spotlight } from "./Spotlight";
import { useHeroGeometry, useLamp } from "./useLamp";

// The jeweller's lamp hero (design 1.10 Home §1, 7.2 moment 1). It fills the first screen under the
// notice and the header. One CSS grid places the eyebrow, the shrine (the arch window, its frame and
// the lamp's glints), the headline, the sub and the two CTAs, in that DOM order; each layout only
// places them (.hero-* in index.css), so nothing renders twice and focus runs primary, secondary.
// - Laptop: text in columns 1–6, centred on the window in 7–12, then the promises strip. The window
//   is min(room, 680px) tall at 4:5 but never wider than its six columns, and the headline is
//   capped by the room left for it and by its column (100cqi / 4.12, review finding 1).
// - Phone and tablet: stacked and centred, the headline over the photo's base, the primary CTA
//   before the sub so it stays above the tab bar whatever the sub says, then the promises as a
//   snap row of pills. Landscape phones get a lower window floor (review finding 29).
// Layers, bottom up: the lamp falloff and grain, the shrine, the spotlight and bloom, the glints,
// the gold dust, the type. Calm mode keeps a still, lighter lamp and drops dust, glints, the
// letter reveal and the sheen.

const DUST_LAPTOP = 28;
const DUST_PHONE = 14;
const DUST_LOW_POWER = 8;

/** The glints' places in the photo when home.glints is not set (design 7.2 moment 1). */
const DEFAULT_GLINTS: ReadonlyArray<readonly [number, number]> = [
  [0.3, 0.36],
  [0.52, 0.28],
  [0.68, 0.44],
  [0.41, 0.58],
  [0.6, 0.66],
  [0.24, 0.62],
  [0.75, 0.3],
  [0.48, 0.46],
];

/** One glyph per promise position (the four lines are content, so the glyphs go by place). */
const PROMISE_ICONS: ReadonlyArray<ComponentType<IconProps>> = [IconSeal, IconCalendar, IconRefund, IconWhatsApp];

const FRAME_FADE_ID = "kn-hero-frame-fade";
const FRAME_FADE_GRADIENT_ID = "kn-hero-frame-fade-g";

/**
 * The doorway frame around the window: two gold lines and a kalasam, drawn over the 100×125 photo
 * box. Below 1024px (`fade`) the headline sits on the window's base, so the lines fade out between
 * half and 90% of the height, the way the photo falls into noir, and no base line runs behind the type.
 */
function HeroFrame({ fade }: { fade: boolean }) {
  const gap = 1.8; // the outer line's distance from the photo, in photo-width percent
  const inner = 0.9;
  const finial = 5;
  const outer = { d: archPath(100 + 2 * gap, 125 + 2 * gap), transform: `translate(${-gap} ${-gap})` };
  const inset = { d: archInsetPath(100 + 2 * gap, 125 + 2 * gap, gap - inner), transform: `translate(${-gap} ${-gap})` };
  const line = { stroke: `url(#${GOLD_GRADIENT_ID})`, vectorEffect: "non-scaling-stroke" } as const;
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 100 125" className="hero-frame" fill="none" strokeLinecap="round" strokeLinejoin="round">
      {fade && (
        <defs>
          <linearGradient id={FRAME_FADE_GRADIENT_ID} gradientUnits="userSpaceOnUse" x1="0" y1="62" x2="0" y2="112">
            <stop offset="0" stopColor="#fff" />
            <stop offset="1" stopColor="#000" />
          </linearGradient>
          <mask id={FRAME_FADE_ID} maskUnits="userSpaceOnUse" x={-10} y={-20} width={120} height={160}>
            <rect x={-10} y={-20} width={120} height={160} fill={`url(#${FRAME_FADE_GRADIENT_ID})`} />
          </mask>
        </defs>
      )}
      <g mask={fade ? `url(#${FRAME_FADE_ID})` : undefined}>
        <path {...outer} {...line} strokeWidth={1.25} />
        <path {...inset} {...line} strokeWidth={0.9} strokeOpacity={0.7} />
        <path d={kalasamPath(finial)} transform={`translate(50 ${-gap - finial})`} {...line} strokeWidth={1.1} />
      </g>
    </svg>
  );
}

/** A pulli kolam border under the window's base: dots with a line looping between them. */
function KolamRow() {
  const n = 9;
  const step = 12;
  const w = (n - 1) * step;
  let d = "M0 6";
  for (let i = 0; i < n - 1; i++) {
    const x = i * step;
    const up = i % 2 === 0;
    d += ` C${x + 3} ${up ? -1 : 13} ${x + 9} ${up ? -1 : 13} ${x + step} 6`;
  }
  return (
    <svg aria-hidden="true" focusable="false" viewBox={`-3 0 ${w + 6} 12`} className="hero-kolam-row" fill="none">
      <path d={d} stroke={`url(#${GOLD_GRADIENT_ID})`} strokeWidth={1} vectorEffect="non-scaling-stroke" strokeLinecap="round" />
      {Array.from({ length: n }, (_, i) => (
        <circle key={i} cx={i * step} cy={6} r={1.4} fill={`url(#${GOLD_BEAD_ID})`} />
      ))}
    </svg>
  );
}

function dustCount(): number {
  if (typeof navigator !== "undefined" && (navigator.hardwareConcurrency ?? 8) <= 4) return DUST_LOW_POWER;
  try {
    return window.matchMedia("(max-width: 767px)").matches ? DUST_PHONE : DUST_LAPTOP;
  } catch {
    return DUST_PHONE;
  }
}

export function LampHero() {
  const { home } = site;
  const calm = useCalmMotion();
  const laptop = useMediaQuery(LAPTOP);
  const pointerFx = useMediaQuery(POINTER_FX);
  const hero = useRef<HTMLElement>(null);
  const photo = useRef<HTMLDivElement>(null);
  // Ambient loops and the sweep stop while the hero is offscreen.
  const visible = useOnScreen(hero);
  const geo = useHeroGeometry(hero, photo, laptop);
  const mode = calm ? "still" : pointerFx && !previewLampSweep() ? "follow" : "sweep";
  const lamp = useLamp(hero, geo, { mode, visible });
  const [dust] = useState(dustCount);
  const glints = (home.glints ?? DEFAULT_GLINTS).slice(0, laptop ? 12 : 4);

  /** "Find your function": to the picker, then focus on its checked occasion (design 1.10 Home §1). */
  const findFunction = () => {
    const target = document.getElementById("function");
    if (!target) return;
    target.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    target.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]')?.focus({ preventScroll: true });
  };

  return (
    <section ref={hero} className="hero" data-surface="dark" data-paused={!visible || undefined}>
      <div aria-hidden="true" className="hero-bg" />
      <div className="wrap hero-body">
        <div className="hero-main">
          <p className="hero-eyebrow t-label text-gold-ink">
            <KeepHyphens text={home.eyebrow} />
          </p>
          <div className="hero-shrine">
            <div ref={photo} className="hero-window">
              <Picture photo={home.heroPhoto} sizes={SIZES.hero} priority tone="dark" className="arch hero-photo" />
              <HeroFrame fade={!laptop} />
            </div>
            <KolamRow />
          </div>
          <div className="hero-title-box">
            <HeadlineReveal lines={home.headline} />
          </div>
          <p className="hero-sub t-lead text-cream-2">
            <KeepHyphens text={home.sub} />
          </p>
          <div className="hero-ctas">
            <Magnetic className="hero-cta-primary">
              <Button className="w-full lg:w-auto" onClick={findFunction}>
                {copy.hero.primary}
              </Button>
            </Magnetic>
            <ButtonLink to="/collections/" variant="secondary" className="hero-cta-secondary">
              {copy.hero.secondary}
            </ButtonLink>
          </div>
          <span aria-hidden="true" className="hero-cue">
            <span className="hero-cue-dot" />
          </span>
        </div>
        {/* Below 1024px a snap row of pills: focusable, so a keyboard can scroll it (design 10.2). */}
        <ul className="hero-promises" aria-label={copy.hero.promises} tabIndex={laptop ? undefined : 0}>
          {home.promises.map((promise, i) => {
            const Icon = PROMISE_ICONS[i % PROMISE_ICONS.length];
            return (
              <li key={promise} className="hero-promise">
                <Icon size={20} className="shrink-0 text-gold-ink" />
                <span>{promise}</span>
              </li>
            );
          })}
        </ul>
      </div>
      {geo && <Spotlight lamp={lamp} geo={geo} calm={calm} />}
      {/* The grain sits over the lamp's darkness, so the hero's grain matches the shell's above it
          (under the darkness it would read as a seam under the header). The photo itself stays clear. */}
      {geo && (
        <div
          aria-hidden="true"
          className="hero-grain"
          style={{ "--hole-x": `${geo.px}px`, "--hole-y": `${geo.py}px`, "--hole-w": `${geo.pw}px`, "--hole-h": `${geo.ph}px` } as CSSProperties}
        />
      )}
      {geo && !calm && <Glints lamp={lamp} geo={geo} points={glints} />}
      {!calm && <GoldDust count={dust} />}
    </section>
  );
}
