import { useCallback, useEffect, useRef } from "react";
import { useLocation, useNavigate, useNavigationType, type Location } from "react-router";

// The history half of the overlay stack (design 3.4). Opening an overlay pushes the same location
// with the open overlay names in `state.overlays`, so Android Back and the browser's Back button
// close it. A UI close (Esc, the close button, the scrim) goes back through that entry when it
// exists, and the POP does the closing, so both paths share one code path.

/** The overlay names a history entry records. */
export function overlaysIn(state: unknown): string[] {
  if (typeof state !== "object" || state === null) return [];
  const list = (state as { overlays?: unknown }).overlays;
  return Array.isArray(list) ? list.filter((name): name is string => typeof name === "string") : [];
}

function withOverlays(state: unknown, overlays: string[]): Record<string, unknown> {
  const base = typeof state === "object" && state !== null && !Array.isArray(state) ? (state as Record<string, unknown>) : {};
  return { ...base, overlays };
}

const sameLocation = (loc: Location) => ({ pathname: loc.pathname, search: loc.search, hash: loc.hash });

export interface OverlayHistory {
  /** The overlays the current entry records. */
  current(): string[];
  /** A new entry for the same location, recording `overlays`. */
  push(overlays: string[]): void;
  /** Rewrites the current entry's overlays, for a swap or a cleanup. */
  replace(overlays: string[]): void;
  /** One step back; the POP then closes the top overlay. */
  back(): void;
}

/**
 * `onPop(wanted)` runs after every POP, and on the first render (which React Router reports as a
 * POP), with the overlays the new entry records. It closes every open overlay that isn't wanted,
 * top first, and returns the wanted names that are actually open. When that differs from what the
 * entry records (left over from a reload or a forward navigation), the entry is rewritten without
 * them, so an overlay never reopens from history.
 */
export function useOverlayHistory(onPop: (wanted: string[]) => string[]): OverlayHistory {
  const location = useLocation();
  const navType = useNavigationType();
  const navigate = useNavigate();
  const locationRef = useRef(location);
  locationRef.current = location;
  const onPopRef = useRef(onPop);
  onPopRef.current = onPop;

  const current = useCallback(() => overlaysIn(locationRef.current.state), []);
  const push = useCallback(
    (overlays: string[]) => {
      const loc = locationRef.current;
      navigate(sameLocation(loc), { replace: false, state: withOverlays(loc.state, overlays) });
    },
    [navigate],
  );
  const replace = useCallback(
    (overlays: string[]) => {
      const loc = locationRef.current;
      navigate(sameLocation(loc), { replace: true, state: withOverlays(loc.state, overlays) });
    },
    [navigate],
  );
  const back = useCallback(() => navigate(-1), [navigate]);

  useEffect(() => {
    if (navType !== "POP") return;
    const wanted = overlaysIn(location.state);
    const open = onPopRef.current(wanted);
    if (open.length !== wanted.length) replace(open);
  }, [location, navType, replace]);

  return { current, push, replace, back };
}
