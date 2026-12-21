import { useCallback, useEffect, useRef, useState, type FocusEvent } from "react";

// A non-modal disclosure (design 10.2): the laptop filter popovers. A button with aria-expanded
// and aria-controls opens a panel next to it. It closes on Esc (focus returns to the button), on a
// press outside, and when focus leaves the region. Opening one closes any other, because the press
// or the focus move lands outside it.

export function useDisclosure<R extends HTMLElement = HTMLDivElement, B extends HTMLElement = HTMLButtonElement>() {
  const [open, setOpen] = useState(false);
  const region = useRef<R>(null);
  const button = useRef<B>(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      e.preventDefault();
      const hadFocus = region.current?.contains(document.activeElement) ?? false;
      setOpen(false);
      if (hadFocus) button.current?.focus();
    };
    const onPointerDown = (e: PointerEvent) => {
      if (region.current && e.target instanceof Node && !region.current.contains(e.target)) setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  // Only a focus move to somewhere else closes it. A press on a chip inside it may blur with no new
  // target (Safari doesn't focus buttons on click); presses outside are the pointerdown's job.
  const onBlur = useCallback((e: FocusEvent) => {
    if (e.relatedTarget instanceof Node && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
  }, []);
  const toggle = useCallback(() => setOpen((o) => !o), []);
  const close = useCallback(() => setOpen(false), []);

  return { open, region, button, onBlur, toggle, close };
}
