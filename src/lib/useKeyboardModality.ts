import { useEffect, useRef, type MutableRefObject } from "react";

/**
 * Whether the last interaction was a key press (copied from special, design 3.4). Lets a component
 * move focus for keyboard users only, so touch users never see a stray focus ring.
 */
export function useKeyboardModality(): MutableRefObject<boolean> {
  const keyboard = useRef(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.metaKey && !e.ctrlKey && !e.altKey) keyboard.current = true;
    };
    const onPointer = () => {
      keyboard.current = false;
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("pointerdown", onPointer, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("pointerdown", onPointer, true);
    };
  }, []);
  return keyboard;
}
