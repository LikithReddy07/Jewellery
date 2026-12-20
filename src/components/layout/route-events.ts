// Two moments of a page change that ScrollManager and RouteAnnouncer wait for (design 3.4, 10.2).
// With AnimatePresence mode="wait" and lazy pages, the new page mounts only after the old one has
// faded out and its chunk has loaded, so neither can act on the location change alone.

type Listener<T> = (value: T) => void;

function signal<T>() {
  const listeners = new Set<Listener<T>>();
  return {
    emit(value: T): void {
      for (const listener of [...listeners]) listener(value);
    },
    subscribe(listener: Listener<T>): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

const ready = signal<HTMLElement>();
const exited = signal<void>();

/**
 * Review finding 12: every page renders its <h1> through PageTitle, which calls
 * routeAnnouncer.ready(el) in useLayoutEffect. Only then does the announcer focus and announce it.
 */
export const routeAnnouncer = {
  ready: (title: HTMLElement): void => ready.emit(title),
  onReady: ready.subscribe,
};

/** PageTransition reports the old page's exit; ScrollManager scrolls to the top then. */
export const pageTransition = {
  exited: (): void => exited.emit(),
  onExited: exited.subscribe,
};
