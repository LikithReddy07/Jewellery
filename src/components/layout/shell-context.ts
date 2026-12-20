import { createContext, useContext } from "react";

// The phone BottomStack's two slots (design 1.7): the page action bar and the toasts. AppShell
// owns them; BottomBarSlot and Toasts render into them through portals.

export interface ShellSlots {
  /** Where a page's action bar renders (the sticky booking bar, the bag actions, Add the whole look). */
  actionSlot: HTMLElement | null;
  /** Where toasts render on phones and tablets while no overlay is open. */
  toastSlot: HTMLElement | null;
  /** Called by BottomBarSlot while it is mounted, so --bar-h counts its height; returns the cleanup. */
  registerBar(): () => void;
}

export const ShellSlotsContext = createContext<ShellSlots>({
  actionSlot: null,
  toastSlot: null,
  registerBar: () => () => undefined,
});

export function useShellSlots(): ShellSlots {
  return useContext(ShellSlotsContext);
}
