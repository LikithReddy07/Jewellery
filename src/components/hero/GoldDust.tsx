import { useLayoutEffect, useMemo, useRef, type CSSProperties } from "react";

// Gold dust (design 7.2 moment 1, layer 6): motes that rise through the whole hero on a CSS loop,
// so they cost no JS per frame. A seeded PRNG (mulberry32, seed 7) places them, so every render
// matches. Each starts at the hero's bottom edge and rises 1.1 × the hero's height (--rise, kept
// by a ResizeObserver: a translate percentage would refer to the 2–4px mote, not the hero), drifting
// up to 20px sideways (--dx), over 14–26s, with a negative delay so they are mid-flight at first
// paint. The loop pauses while the hero is offscreen ([data-paused]). Not mounted in calm mode.

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Mote {
  x: number;
  size: number;
  dx: number;
  duration: number;
  delay: number;
}

function motes(count: number): Mote[] {
  const rand = mulberry32(7);
  return Array.from({ length: count }, () => {
    const duration = 14 + rand() * 12;
    return { x: rand() * 100, size: 2 + rand() * 2, dx: -20 + rand() * 40, duration, delay: rand() * duration };
  });
}

export function GoldDust({ count }: { count: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const list = useMemo(() => motes(count), [count]);

  useLayoutEffect(() => {
    const el = ref.current;
    const hero = el?.parentElement;
    if (!el || !hero) return undefined;
    const measure = () => el.style.setProperty("--rise", `${Math.round(hero.offsetHeight * 1.1)}px`);
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} aria-hidden="true" className="dust">
      {list.map((p, i) => (
        <span
          key={i}
          className="dust-mote"
          style={
            {
              left: `${p.x.toFixed(2)}%`,
              width: `${p.size.toFixed(1)}px`,
              height: `${p.size.toFixed(1)}px`,
              "--dx": `${p.dx.toFixed(1)}px`,
              animationDuration: `${p.duration.toFixed(1)}s`,
              animationDelay: `${(-p.delay).toFixed(1)}s`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
