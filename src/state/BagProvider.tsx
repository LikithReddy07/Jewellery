import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { catalog, pieceByCode } from "../config/catalog";
import type { IsoDate } from "../config/content.types";
import { today } from "../lib/clock";
import { copy, fill, plural } from "../lib/copy";
import { estimate } from "../lib/estimate";
import { readKey, removeKey, storageNotes, writeKey } from "../lib/storage";
import { BagContext, type AddOptions, type AddResult, type BagContextValue } from "./bag-context";
import { BAG_KEY, MAX_ITEMS, bagReducer, parseBag, serializeBag, type BagAction, type BagState } from "./bag-store";
import { useUi } from "./ui-context";

// The bag's side effects (design 6.1, 6.9): load once from localStorage, write the six stored
// fields after every change, follow other tabs through the `storage` event, and announce adds and
// removals in the live region. Storage failures leave the bag working in memory. The estimate
// (6.3) follows the stored codes and dates.

const countLine = (n: number): string => plural(n, ...copy.bag.count);

function load(): { state: BagState; dropped: number } {
  const raw = readKey(BAG_KEY);
  const parsed = parseBag(raw, catalog, today());
  if (parsed.malformed) {
    removeKey(BAG_KEY);
    storageNotes.add("bag storage reset");
  }
  return { state: parsed.state, dropped: parsed.dropped };
}

export function BagProvider({ children }: { children: ReactNode }) {
  const { toast, announce } = useUi();
  const [initial] = useState(load);
  const [state, setState] = useState(initial.state);
  // The reducer runs against this ref, so two adds in one tick both see the bag as it really is.
  const stateRef = useRef(state);

  const apply = useCallback((action: BagAction): BagState => {
    const next = bagReducer(stateRef.current, action);
    if (next !== stateRef.current) {
      stateRef.current = next;
      setState(next);
    }
    return next;
  }, []);

  // copy.storageNotice, once, for codes from the last visit that are gone from the catalogue.
  const noticeShown = useRef(false);
  useEffect(() => {
    if (initial.dropped === 0 || noticeShown.current) return;
    noticeShown.current = true;
    toast(plural(initial.dropped, ...copy.storageNotice));
  }, [initial.dropped, toast]);

  // serializeBag writes exactly the six stored fields (design 6.1, 11.2).
  useEffect(() => {
    writeKey(BAG_KEY, serializeBag(state));
  }, [state]);

  // Other tabs.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== null && e.key !== BAG_KEY) return;
      const parsed = parseBag(e.key === null ? null : e.newValue, catalog, today());
      stateRef.current = parsed.state;
      setState(parsed.state);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const add = useCallback(
    (code: string, options: AddOptions = {}): AddResult => {
      const piece = pieceByCode(code);
      if (!piece || !piece.available) return "unavailable";
      const before = stateRef.current;
      if (before.items.includes(code)) return "in-bag";
      if (before.items.length >= MAX_ITEMS) {
        toast(copy.bag.full);
        return "full";
      }
      const next = apply({ type: "ADD", code });
      if (options.occasion && next.occasion === null) apply({ type: "SET_OCCASION", slug: options.occasion });
      announce(fill(copy.live.added, { name: piece.name, count: countLine(next.items.length) }));
      return "added";
    },
    [apply, announce, toast],
  );

  const addMany = useCallback(
    (codes: readonly string[], options: AddOptions = {}): number => {
      const before = stateRef.current;
      const wanted = codes.filter((code, i) => {
        const piece = pieceByCode(code);
        return piece !== undefined && piece.available && !before.items.includes(code) && codes.indexOf(code) === i;
      });
      const room = MAX_ITEMS - before.items.length;
      const fits = wanted.slice(0, Math.max(0, room));
      if (fits.length < wanted.length) toast(copy.bag.full);
      if (fits.length === 0) return 0;
      const next = apply({ type: "ADD_MANY", codes: fits });
      if (options.occasion && next.occasion === null) apply({ type: "SET_OCCASION", slug: options.occasion });
      // One announcement for the lot (design 7.2 moment 6); the flight or its toast stays silent.
      announce(fill(plural(fits.length, ...copy.live.addedMany), { count: countLine(next.items.length) }));
      return fits.length;
    },
    [apply, announce, toast],
  );

  const remove = useCallback(
    (code: string) => {
      const piece = pieceByCode(code);
      const next = apply({ type: "REMOVE", code });
      if (piece) announce(fill(copy.live.removed, { name: piece.name, count: countLine(next.items.length) }));
    },
    [apply, announce],
  );

  const setOccasion = useCallback((slug: string | null) => void apply({ type: "SET_OCCASION", slug }), [apply]);
  const setFunctionDate = useCallback((date: IsoDate | null) => void apply({ type: "SET_FUNCTION_DATE", date, today: today() }), [apply]);
  const setCollectDate = useCallback((date: IsoDate | null) => void apply({ type: "SET_COLLECT", date }), [apply]);
  const setReturnDate = useCallback((date: IsoDate | null) => void apply({ type: "SET_RETURN", date }), [apply]);
  const clear = useCallback(() => void apply({ type: "CLEAR" }), [apply]);

  const value = useMemo<BagContextValue>(() => {
    const pieces = state.items.flatMap((code) => pieceByCode(code) ?? []);
    return {
      state,
      pieces,
      estimate: estimate(state.items, { collect: state.collectDate, return: state.returnDate }, catalog),
      count: state.items.length,
      has: (code) => state.items.includes(code),
      add,
      addMany,
      remove,
      setOccasion,
      setFunctionDate,
      setCollectDate,
      setReturnDate,
      clear,
    };
  }, [state, add, addMany, remove, setOccasion, setFunctionDate, setCollectDate, setReturnDate, clear]);

  return <BagContext.Provider value={value}>{children}</BagContext.Provider>;
}
