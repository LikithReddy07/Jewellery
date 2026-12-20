import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useShellSlots } from "./shell-context";

/**
 * A page's action bar on phones and tablets (design 1.7): the sticky booking bar, the bag actions,
 * "Add the whole look". It renders into the BottomStack, directly on the tab bar, so bars and
 * toasts can never overlap or float. While it is mounted, --bar-h is 64px and the footer leaves
 * room for it (review finding 4). Laptops have no BottomStack, so the bar doesn't show there.
 */
export function BottomBarSlot({ children }: { children: ReactNode }) {
  const { actionSlot, registerBar } = useShellSlots();
  useEffect(() => registerBar(), [registerBar]);
  return actionSlot ? createPortal(<div className="pointer-events-auto">{children}</div>, actionSlot) : null;
}
