import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { catalog, pieceByCode } from "../config/catalog";
import { copy, fill, plural } from "../lib/copy";
import { readKey, removeKey, storageNotes, writeKey } from "../lib/storage";
import { SavedContext, type SavedContextValue } from "./saved-context";
import { SAVED_KEY, parseSaved, serializeSaved, toggleSaved, type SavedState } from "./saved-store";
import { useUi } from "./ui-context";

// Saved pieces' side effects (design 3.3, 6.1): load once from localStorage, write `{ v, codes }`
// after every change, follow other tabs through the `storage` event, and confirm each toggle with a
// toast. A save is read out as "Saved {name}." (design 6.9) and a removal as its toast. Storage
// failures leave the list working in memory.

function load(): { state: SavedState; dropped: number } {
  const parsed = parseSaved(readKey(SAVED_KEY), catalog);
  if (parsed.malformed) {
    removeKey(SAVED_KEY);
    storageNotes.add("saved storage reset");
  }
  return { state: parsed.state, dropped: parsed.dropped };
}

export function SavedProvider({ children }: { children: ReactNode }) {
  const { toast, announce } = useUi();
  const [initial] = useState(load);
  const [state, setState] = useState(initial.state);
  // Toggles run against this ref, so two taps in one tick both see the list as it really is.
  const stateRef = useRef(state);

  // copy.storageNotice, once, for saved codes that are gone from the catalogue.
  const noticeShown = useRef(false);
  useEffect(() => {
    if (initial.dropped === 0 || noticeShown.current) return;
    noticeShown.current = true;
    toast(plural(initial.dropped, ...copy.storageNotice));
  }, [initial.dropped, toast]);

  useEffect(() => {
    writeKey(SAVED_KEY, serializeSaved(state));
  }, [state]);

  // Other tabs.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== null && e.key !== SAVED_KEY) return;
      const parsed = parseSaved(e.key === null ? null : e.newValue, catalog);
      stateRef.current = parsed.state;
      setState(parsed.state);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const toggle = useCallback<SavedContextValue["toggle"]>(
    (code) => {
      const { state: next, result } = toggleSaved(stateRef.current, code);
      if (result === "full") {
        toast(copy.saved.full);
        return result;
      }
      stateRef.current = next;
      setState(next);
      if (result === "saved") {
        // The live region names the piece (design 6.9), so the toast stays silent, as an add's does.
        const piece = pieceByCode(code);
        toast(copy.toasts.saved, { announce: false });
        announce(piece ? fill(copy.live.saved, { name: piece.name }) : copy.toasts.saved);
      } else {
        toast(copy.toasts.unsaved);
      }
      return result;
    },
    [toast, announce],
  );

  const value = useMemo<SavedContextValue>(
    () => ({ codes: state.codes, count: state.codes.length, has: (code) => state.codes.includes(code), toggle }),
    [state, toggle],
  );

  return <SavedContext.Provider value={value}>{children}</SavedContext.Provider>;
}
