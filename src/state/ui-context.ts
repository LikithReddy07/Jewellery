import { createContext, useContext } from "react";

// UI state shared by the shell (design 3.3, 3.4): the overlay stack, toasts and the live region.
// Two contexts, so a toast or an announcement re-renders only the toast list and the live region.

/** Base overlays: the bag drawer, the menu sheet, the filter sheet, the zoom gallery. Child
 * overlays: the copy-message dialog and the share fallback, which may sit on top of a base. */
export type OverlayKind = "base" | "child";

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface Toast {
  id: number;
  text: string;
  action?: ToastAction;
}

export interface ToastOptions {
  action?: ToastAction;
  /** false when the live region already says the same thing (an add announces the bag count). */
  announce?: boolean;
}

export interface UiContextValue {
  /** Opens an overlay on the stack and records it in history. The opener is the focused element. */
  openOverlay(entry: { name: string; kind: OverlayKind }): void;
  /** A UI close (Esc, close button, scrim, drag). Goes back through the overlay's history entry
   * when it has one, so the POP closes it; `onClosed` runs once it has closed. */
  closeOverlay(name: string, options?: { onClosed?: () => void }): void;
  /** Empties the stack at once without touching history, for links inside an overlay. Returns the
   * bottom overlay's opener, for focus when the link leads to the page already showing. */
  closeAll(): HTMLElement | null;
  isOpen(name: string): boolean;
  /** Only the top overlay is live: it traps focus and answers Esc. */
  isTop(name: string): boolean;
  /** Dialog and Sheet register their panel (made inert under a child) and their toast slot. */
  registerOverlay(name: string, parts: { panel: HTMLElement | null; toastSlot: HTMLElement | null } | null): void;
  /** The top overlay's toast slot, or null when no overlay is open. */
  topToastSlot: HTMLElement | null;
  overlayOpen: boolean;
  toast(text: string, options?: ToastOptions): void;
  dismissToast(id: number): void;
  /** A polite announcement in the shell's live region. */
  announce(text: string): void;
  /** Feedback for a piece added to the bag from `source`. The flight to the bag arrives with the
   * bag (build increment 8); until then this is the documented fallback, the toast. */
  flyToBag(source: Element | null, code: string): void;
}

export interface UiLiveValue {
  toasts: Toast[];
  liveText: string;
}

export const UiContext = createContext<UiContextValue | null>(null);
export const UiLiveContext = createContext<UiLiveValue>({ toasts: [], liveText: "" });

/** The name of the overlay a component renders inside, or null in the page. PageLink reads it. */
export const OverlayContext = createContext<string | null>(null);

export function useUi(): UiContextValue {
  const value = useContext(UiContext);
  if (!value) throw new Error("useUi() must be used inside <UiProvider>.");
  return value;
}

export function useUiLive(): UiLiveValue {
  return useContext(UiLiveContext);
}
