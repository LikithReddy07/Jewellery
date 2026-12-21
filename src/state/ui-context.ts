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

/** Where the bag drawer opens (design 6.9): at the items, or at "01 Your function" with focus on the first empty field. */
export type BagFocus = "items" | "form";

export interface FlyOptions {
  /** How many pieces were added; up to 6 clones fly. */
  count?: number;
  /** Shown, silently, when the flight can't run. Defaults to toasts.added. */
  toast?: string;
}

export interface UiContextValue {
  /** Opens an overlay on the stack and records it in history (unless `history` is false, for the
   * DEV ?drawer=open load). The opener is the focused element. */
  openOverlay(entry: { name: string; kind: OverlayKind; history?: boolean }): void;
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
  /**
   * Feedback for pieces added to the bag from `source` (design 7.2 moment 6): the flight into the
   * bag, or, in calm mode or when it can't fly, a silent toast. The add itself has been announced.
   */
  flyToBag(source: Element | null, options?: FlyOptions): void;
  /**
   * The Bag buttons, "In your bag · Open" and "Book on WhatsApp" (design 6.9). On /bag/ itself it
   * scrolls to the top and focuses the page's <h1> instead, as the page shows everything already.
   */
  openBag(focus?: BagFocus, options?: { history?: boolean }): void;
  closeBag(): void;
  /** Where the drawer should open; `seq` changes with every openBag(). */
  bagFocus: { focus: BagFocus; seq: number };
}

/** The bag drawer's name on the overlay stack. */
export const BAG_OVERLAY = "bag";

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
