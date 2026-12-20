import { useEffect, type RefObject } from "react";

// Focus trap for the live overlay (design 3.4). Activating focuses `initialFocus`, or the first
// focusable element, unless focus is already inside; then Tab and Shift+Tab loop inside `ref`.
// Deactivating does nothing: the overlay stack owns focus return, so a trap that is only paused
// under a child overlay never moves focus.

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * The elements Tab can reach inside `root`. Visibility is tested with getClientRects(), not
 * offsetParent, which is null for position: fixed elements and would drop a fixed close button
 * from the loop (review finding 15). Anything inside an inert subtree is skipped too.
 */
export function focusablesIn(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => el.getClientRects().length > 0 && !el.closest("[inert]"),
  );
}

export function useFocusTrap(
  ref: RefObject<HTMLElement | null>,
  active: boolean,
  { initialFocus }: { initialFocus?: RefObject<HTMLElement | null> } = {},
): void {
  useEffect(() => {
    if (!active) return undefined;
    const root = ref.current;
    if (!root) return undefined;
    if (!root.contains(document.activeElement)) {
      const target = initialFocus?.current ?? focusablesIn(root)[0] ?? root;
      target.focus({ preventScroll: true });
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Tab" || e.defaultPrevented) return;
      const list = focusablesIn(root);
      if (list.length === 0) {
        e.preventDefault();
        root.focus({ preventScroll: true });
        return;
      }
      const first = list[0];
      const last = list[list.length - 1];
      const current = document.activeElement;
      if (current === root) {
        // The panel itself holds focus (nothing was focusable when it opened).
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
        return;
      }
      const inside = current instanceof Node && root.contains(current);
      if (e.shiftKey && (current === first || !inside)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (current === last || !inside)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [ref, active, initialFocus]);
}
