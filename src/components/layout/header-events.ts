// Whether the phone header is tucked away (design 1.10 Collection). The sticky filter bar sits
// under the header while it shows and at the top edge while it is hidden, so the two never
// overlap. Header reports every change from a layout effect, in the same frame as its own slide,
// and the bar follows with the same 220ms curve.

type Listener = (hidden: boolean) => void;

const listeners = new Set<Listener>();
let current = false;

export const headerVisibility = {
  /** The header's state right now. */
  hidden: (): boolean => current,
  set(hidden: boolean): void {
    if (hidden === current) return;
    current = hidden;
    for (const listener of [...listeners]) listener(hidden);
  },
  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
