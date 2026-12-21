import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocation } from "react-router";
import { copy } from "../lib/copy";
import { flyToBag as fly } from "../lib/fly";
import { useCalmMotion } from "../lib/motion";
import { useOverlayHistory } from "../lib/useOverlayHistory";
import {
  BAG_OVERLAY,
  UiContext,
  UiLiveContext,
  type BagFocus,
  type OverlayKind,
  type Toast,
  type ToastOptions,
  type UiContextValue,
} from "./ui-context";

// The overlay stack, toasts and the live region (design 3.3, 3.4). The stack alone decides which
// overlay is live: only the top one traps focus and answers Esc, everything under it is inert, and
// at most one base and one child are open at a time.

interface OverlayEntry {
  name: string;
  kind: OverlayKind;
  /** The element focused when the overlay opened; focus returns there when it closes. */
  opener: HTMLElement | null;
  onClosed?: () => void;
  /** A history back is on its way; ignore further close requests until the POP lands. */
  closing?: boolean;
}

interface OverlayParts {
  panel: HTMLElement | null;
  toastSlot: HTMLElement | null;
}

const TOAST_MS = 4000;
const TOAST_ACTION_MS = 6500;
const MAX_TOASTS = 3;

function focusedElement(): HTMLElement | null {
  const el = document.activeElement;
  return el instanceof HTMLElement && el !== document.body ? el : null;
}

/** To the opener while it is still in the document, else to the page (design 3.4). */
function returnFocus(opener: HTMLElement | null): void {
  const target = opener && opener.isConnected ? opener : document.getElementById("main");
  target?.focus({ preventScroll: true });
}

export function UiProvider({ children }: { children: ReactNode }) {
  const [stack, setStack] = useState<OverlayEntry[]>([]);
  const stackRef = useRef<OverlayEntry[]>([]);
  const partsRef = useRef(new Map<string, OverlayParts>());
  const [slots, setSlots] = useState<Record<string, HTMLElement | null>>({});

  // Inert and the scroll lock are written straight to the DOM in the same task as the stack
  // change, so focus can return to an opener in the same call (it can't focus inside an inert tree).
  const applyDom = useCallback((next: readonly OverlayEntry[]) => {
    const root = document.getElementById("root");
    // React 18.3 has no inert prop, so it is set on the element (design 3.2).
    if (root) root.inert = next.length > 0;
    if (next.length > 0) document.documentElement.setAttribute("data-overlay", "");
    else document.documentElement.removeAttribute("data-overlay");
    next.forEach((entry, i) => {
      const panel = partsRef.current.get(entry.name)?.panel;
      if (panel) panel.inert = i < next.length - 1;
    });
  }, []);

  const commit = useCallback(
    (next: OverlayEntry[]) => {
      stackRef.current = next;
      setStack(next);
      applyDom(next);
    },
    [applyDom],
  );

  /** Closes `name` and anything above it, without touching history. */
  const dismiss = useCallback(
    (name: string) => {
      const current = stackRef.current;
      const i = current.findIndex((e) => e.name === name);
      if (i < 0) return;
      const removed = current.slice(i);
      commit(current.slice(0, i));
      returnFocus(removed[0].opener);
      for (const entry of removed.reverse()) entry.onClosed?.();
    },
    [commit],
  );

  const history = useOverlayHistory((wanted) => {
    for (const entry of [...stackRef.current].reverse()) {
      if (!wanted.includes(entry.name)) dismiss(entry.name);
    }
    const open = stackRef.current.map((e) => e.name);
    return wanted.filter((name) => open.includes(name));
  });
  const historyRef = useRef(history);
  historyRef.current = history;

  const openOverlay = useCallback<UiContextValue["openOverlay"]>(
    ({ name, kind, history = true }) => {
      const current = stackRef.current;
      if (current.some((e) => e.name === name)) return;
      const recorded = historyRef.current.current();
      const opener = focusedElement();

      if (kind === "base") {
        if (current.length > 0) {
          // A base over an open overlay: the UI never does this, because everything outside the
          // live overlay is inert. If code does it anyway, the old one closes directly and the new
          // one takes over its history entry (design 3.4).
          const next = [{ name, kind, opener: current[0].opener }];
          commit(next);
          if (current.some((e) => recorded.includes(e.name))) historyRef.current.replace([name]);
          else historyRef.current.push([name]);
          return;
        }
        commit([{ name, kind, opener }]);
        // DEV ?drawer=open opens the drawer on load without an entry; it then closes directly.
        if (history) historyRef.current.push([name]);
        return;
      }

      const top = current[current.length - 1];
      if (top?.kind === "child") {
        // A child over a child swaps the same way.
        const next = [...current.slice(0, -1), { name, kind, opener: top.opener }];
        commit(next);
        const names = next.map((e) => e.name);
        if (recorded[recorded.length - 1] === top.name) historyRef.current.replace(names);
        else historyRef.current.push(names);
        return;
      }
      const next = [...current, { name, kind, opener }];
      commit(next);
      historyRef.current.push(next.map((e) => e.name));
    },
    [commit],
  );

  const closeOverlay = useCallback<UiContextValue["closeOverlay"]>(
    (name, options) => {
      const current = stackRef.current;
      const entry = current.find((e) => e.name === name);
      if (!entry || entry.closing) return;
      if (options?.onClosed) entry.onClosed = options.onClosed;
      const recorded = historyRef.current.current();
      if (current[current.length - 1] === entry && recorded[recorded.length - 1] === name) {
        // Close through history: the POP lands in useOverlayHistory and dismisses it.
        entry.closing = true;
        historyRef.current.back();
      } else {
        // No entry of its own (DEV ?drawer=open pushes none): close directly.
        dismiss(name);
      }
    },
    [dismiss],
  );

  const closeAll = useCallback(() => {
    const current = stackRef.current;
    if (current.length === 0) return null;
    const opener = current[0].opener;
    commit([]);
    return opener;
  }, [commit]);

  const registerOverlay = useCallback<UiContextValue["registerOverlay"]>(
    (name, parts) => {
      if (parts) partsRef.current.set(name, parts);
      else partsRef.current.delete(name);
      applyDom(stackRef.current);
      const slot = parts?.toastSlot ?? null;
      setSlots((prev) => (prev[name] === slot ? prev : { ...prev, [name]: slot }));
    },
    [applyDom],
  );

  // Esc closes the top overlay only (design 3.4).
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || e.isComposing) return;
      const top = stackRef.current[stackRef.current.length - 1];
      if (!top || top.closing) return;
      e.preventDefault();
      closeOverlay(top.name);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeOverlay]);

  // Toasts and the live region.
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [liveText, setLiveText] = useState("");
  const toastSeq = useRef(0);

  const announce = useCallback((text: string) => {
    // A trailing no-break space makes a repeat of the same text a change, so it is read again.
    setLiveText((prev) => (prev === text ? `${text}\u00a0` : text));
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (text: string, options: ToastOptions = {}) => {
      const id = ++toastSeq.current;
      setToasts((list) => [...list.filter((t) => t.text !== text), { id, text, action: options.action }].slice(-MAX_TOASTS));
      if (options.announce !== false) announce(text);
      window.setTimeout(() => dismissToast(id), options.action ? TOAST_ACTION_MS : TOAST_MS);
    },
    [announce, dismissToast],
  );

  // The flight into the bag (design 7.2 moment 6). Calm mode never flies; it, and every case the
  // flight can't handle, falls back to the toast. The add was announced already, so it is silent.
  const calm = useCalmMotion();
  const flyToBag = useCallback<UiContextValue["flyToBag"]>(
    (source, options = {}) => {
      if (!calm && fly(source, options.count ?? 1)) return;
      toast(options.toast ?? copy.toasts.added, { announce: false });
    },
    [calm, toast],
  );

  // The bag drawer (design 6.9). On /bag/ itself the Bag buttons go to the top of the page and its
  // <h1> instead: the page already shows everything the drawer would.
  const { pathname } = useLocation();
  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;
  const calmRef = useRef(calm);
  calmRef.current = calm;
  const [bagFocus, setBagFocus] = useState<{ focus: BagFocus; seq: number }>({ focus: "items", seq: 0 });
  const openBag = useCallback<UiContextValue["openBag"]>(
    (focus = "items", options = {}) => {
      if (pathnameRef.current === "/bag/") {
        window.scrollTo({ top: 0, behavior: calmRef.current ? "instant" : "smooth" });
        document.querySelector<HTMLElement>("#main h1")?.focus({ preventScroll: true });
        return;
      }
      setBagFocus((prev) => ({ focus, seq: prev.seq + 1 }));
      openOverlay({ name: BAG_OVERLAY, kind: "base", history: options.history });
    },
    [openOverlay],
  );
  const closeBag = useCallback(() => closeOverlay(BAG_OVERLAY), [closeOverlay]);

  const value = useMemo<UiContextValue>(() => {
    const names = stack.map((e) => e.name);
    const top = stack[stack.length - 1];
    return {
      openOverlay,
      closeOverlay,
      closeAll,
      isOpen: (name) => names.includes(name),
      isTop: (name) => top?.name === name,
      registerOverlay,
      topToastSlot: top ? (slots[top.name] ?? null) : null,
      overlayOpen: stack.length > 0,
      toast,
      dismissToast,
      announce,
      flyToBag,
      openBag,
      closeBag,
      bagFocus,
    };
  }, [stack, slots, openOverlay, closeOverlay, closeAll, registerOverlay, toast, dismissToast, announce, flyToBag, openBag, closeBag, bagFocus]);

  const live = useMemo(() => ({ toasts, liveText }), [toasts, liveText]);

  return (
    <UiContext.Provider value={value}>
      <UiLiveContext.Provider value={live}>{children}</UiLiveContext.Provider>
    </UiContext.Provider>
  );
}
