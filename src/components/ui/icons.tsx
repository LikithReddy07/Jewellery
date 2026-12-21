import type { ReactNode } from "react";

// Line icons on a 24px grid, drawn for this project (design 1.10 tab bar: arch doorway, marigold,
// three nested arches, heart, potli). Decorative: aria-hidden, never focusable, currentColor.
// Strokes are 1.5 with round caps, as special's glyphs are.

export interface IconProps {
  size?: number;
  className?: string;
}

interface GlyphProps extends IconProps {
  strokeWidth?: number;
  children: ReactNode;
}

function Glyph({ size = 24, className, strokeWidth = 1.5, children }: GlyphProps) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

const r2 = (n: number) => Math.round(n * 100) / 100;

/** A ring of `n` round petals, each an arc from radius rIn bulging out to rOut, for the marigold. */
function petalRing(rIn: number, rOut: number, n: number, phase: number): string {
  const step = (Math.PI * 2) / n;
  const half = rIn * Math.sin(step / 2); // half the chord between two petal roots
  const sag = rOut - rIn * Math.cos(step / 2); // how far the petal bulges past the chord
  const radius = r2((half * half + sag * sag) / (2 * sag));
  const large = sag > radius ? 1 : 0;
  const at = (a: number) => `${r2(12 + rIn * Math.sin(a))} ${r2(12 - rIn * Math.cos(a))}`;
  let d = `M${at(phase)}`;
  for (let i = 1; i <= n; i++) d += `A${radius} ${radius} 0 ${large} 1 ${at(phase + i * step)}`;
  return `${d}Z`;
}

const MARIGOLD_OUTER = petalRing(6.6, 10.6, 10, 0);
const MARIGOLD_INNER = petalRing(3.1, 5.6, 7, Math.PI / 7);

// Tab bar and header.

/** Home: an arch doorway. */
export function IconHome(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M5 20.5V11a7 7 0 0 1 14 0v9.5M3.5 20.5h17M9.75 20.5v-5a2.25 2.25 0 0 1 4.5 0v5M12 4V2.4" />
    </Glyph>
  );
}

/** Occasions: a marigold. */
export function IconMarigold(props: IconProps) {
  return (
    <Glyph {...props} strokeWidth={1.35}>
      <path d={MARIGOLD_OUTER} />
      <path d={MARIGOLD_INNER} />
      <circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none" />
    </Glyph>
  );
}

/** Collections: three nested arches. */
export function IconArches(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M3.75 20.5V11.75a8.25 8.25 0 0 1 16.5 0v8.75M7.5 20.5v-8.5a4.5 4.5 0 0 1 9 0v8.5M11 20.5v-8a1 1 0 0 1 2 0v8M2.25 20.5h19.5" />
    </Glyph>
  );
}

export function IconHeart({ filled = false, ...props }: IconProps & { filled?: boolean }) {
  return (
    <Glyph {...props}>
      <path
        d="M12 20.1C8.5 17.9 4 14.5 4 9.9 4 7.2 6 5.2 8.5 5.2c1.5 0 2.7.7 3.5 1.9.8-1.2 2-1.9 3.5-1.9 2.5 0 4.5 2 4.5 4.7 0 4.6-4.5 8-8 10.2Z"
        fill={filled ? "currentColor" : "none"}
      />
    </Glyph>
  );
}

/** Bag: a potli, the drawstring pouch jewellery comes home in. */
export function IconPotli(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M8.9 9.3C6 11 4.6 13.7 4.6 16.3c0 2.8 2.2 4.7 5 4.7h4.8c2.8 0 5-1.9 5-4.7 0-2.6-1.4-5.3-4.3-7" />
      <path d="M8.9 9.3h6.2M9.4 9.3 8 5.4c1.3.6 2.6.9 4 .9s2.7-.3 4-.9l-1.4 3.9" />
      <path d="M12 9.3l-1.5 2.9M12 9.3l1.5 2.9" />
    </Glyph>
  );
}

/** A speech bubble with a handset, for WhatsApp links. */
export function IconWhatsApp(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M12 3.75a8.25 8.25 0 0 0-7.1 12.45L3.75 20.25l4.2-1.1A8.25 8.25 0 1 0 12 3.75Z" />
      <path
        d="M9.2 8.3c.3-.4.8-.4 1.1 0l.9 1.3c.2.3.2.7-.1 1l-.5.5c.5 1 1.3 1.8 2.3 2.3l.5-.5c.3-.3.7-.3 1-.1l1.3.9c.4.3.4.8 0 1.1-.6.6-1.5.8-2.3.6-2.1-.6-3.9-2.4-4.5-4.5-.2-.8 0-1.8.3-2.6Z"
        strokeWidth={1.25}
      />
    </Glyph>
  );
}

export function IconInstagram(props: IconProps) {
  return (
    <Glyph {...props}>
      <rect x="3.75" y="3.75" width="16.5" height="16.5" rx="4.75" />
      <circle cx="12" cy="12" r="3.9" />
      <circle cx="16.9" cy="7.1" r="0.9" fill="currentColor" stroke="none" />
    </Glyph>
  );
}

/** Menu: two lines, the lower one shorter. */
export function IconMenu(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M4 9h16M9 15h11" />
    </Glyph>
  );
}

export function IconClose(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M6 6l12 12M18 6 6 18" />
    </Glyph>
  );
}

/** Filter and sort: two sliders. */
export function IconFilter(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M4 8h9M17 8h3M4 16h3M11 16h9" />
      <circle cx="15" cy="8" r="2" />
      <circle cx="9" cy="16" r="2" />
    </Glyph>
  );
}

// Direction and state.

export function IconArrowRight(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M4.5 12h15M13.5 6l6 6-6 6" />
    </Glyph>
  );
}

export function IconArrowUpRight(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M7 17 17 7M8.5 7H17v8.5" />
    </Glyph>
  );
}

export function IconChevronDown(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="m6 9 6 6 6-6" />
    </Glyph>
  );
}

export function IconChevronLeft(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="m15 6-6 6 6 6" />
    </Glyph>
  );
}

export function IconChevronRight(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="m9 6 6 6-6 6" />
    </Glyph>
  );
}

export function IconCheck(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </Glyph>
  );
}

export function IconPlus(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M12 5v14M5 12h14" />
    </Glyph>
  );
}

export function IconWarning(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M12 4.5 20.75 19.5H3.25Z" />
      <path d="M12 10v4.25" />
      <circle cx="12" cy="16.9" r="0.85" fill="currentColor" stroke="none" />
    </Glyph>
  );
}

export function IconClock(props: IconProps) {
  return (
    <Glyph {...props}>
      <circle cx="12" cy="12" r="8.25" />
      <path d="M12 7.5V12l3 2" />
    </Glyph>
  );
}

/** Zoom (the piece gallery): a lens with a plus. */
export function IconZoomIn(props: IconProps) {
  return (
    <Glyph {...props}>
      <circle cx="10.5" cy="10.5" r="6.25" />
      <path d="m15.25 15.25 4.75 4.75M10.5 8v5M8 10.5h5" />
    </Glyph>
  );
}

export function IconZoomOut(props: IconProps) {
  return (
    <Glyph {...props}>
      <circle cx="10.5" cy="10.5" r="6.25" />
      <path d="m15.25 15.25 4.75 4.75M8 10.5h5" />
    </Glyph>
  );
}

// The bag's actions.

/** Copy message: two sheets, one over the other. */
export function IconCopy(props: IconProps) {
  return (
    <Glyph {...props}>
      <rect x="8.25" y="8.25" width="11.5" height="11.5" rx="2.25" />
      <path d="M15.75 8.25V6.5A2.25 2.25 0 0 0 13.5 4.25h-7A2.25 2.25 0 0 0 4.25 6.5v7a2.25 2.25 0 0 0 2.25 2.25h1.75" />
    </Glyph>
  );
}

/** Share with family: three linked dots, the family group. */
export function IconShare(props: IconProps) {
  return (
    <Glyph {...props}>
      <circle cx="17.25" cy="5.75" r="2.5" />
      <circle cx="6.75" cy="12" r="2.5" />
      <circle cx="17.25" cy="18.25" r="2.5" />
      <path d="m9 10.7 6-3.65M9 13.3l6 3.65" />
    </Glyph>
  );
}

/** Copy link: two chain links. */
export function IconLink(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M10.6 13.4a3.75 3.75 0 0 0 5.3 0l2.8-2.8a3.75 3.75 0 0 0-5.3-5.3l-1.2 1.2" />
      <path d="M13.4 10.6a3.75 3.75 0 0 0-5.3 0l-2.8 2.8a3.75 3.75 0 0 0 5.3 5.3l1.2-1.2" />
    </Glyph>
  );
}

export function IconPin(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M12 21s6.75-6.1 6.75-11.25a6.75 6.75 0 1 0-13.5 0C5.25 14.9 12 21 12 21Z" />
      <circle cx="12" cy="9.75" r="2.5" />
    </Glyph>
  );
}

// The hero's promises strip (design 1.10 Home §1), one glyph per position.

/** Cleaned and sealed: a wax seal with two ribbon tails and a tick. */
export function IconSeal(props: IconProps) {
  return (
    <Glyph {...props}>
      <circle cx="12" cy="9.5" r="6" />
      <path d="M8.6 14.4 7.25 20.5 12 18.4l4.75 2.1-1.35-6.1M9.4 9.6l1.8 1.8 3.4-3.5" />
    </Glyph>
  );
}

/** Collect and return: a calendar page with the two days marked. */
export function IconCalendar(props: IconProps) {
  return (
    <Glyph {...props}>
      <rect x="4.25" y="5.75" width="15.5" height="14" rx="2.25" />
      <path d="M4.25 10h15.5M8.5 3.75v3.5M15.5 3.75v3.5M8.5 14.25h.01M15.5 14.25h.01M10.25 14.25h3.5" />
    </Glyph>
  );
}

/** Deposit refunded: a coin with an arrow turning back. */
export function IconRefund(props: IconProps) {
  return (
    <Glyph {...props}>
      <circle cx="12" cy="12" r="5" />
      <path d="M19.4 9.5A8 8 0 1 0 20 13M20.25 5.75v4h-4" />
    </Glyph>
  );
}
