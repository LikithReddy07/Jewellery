import type { Catalog, IsoDate } from "../config/content.types.ts";
import { CODE_RE } from "../lib/codes.ts";
import { defaultDates, isIsoDate } from "../lib/dates.ts";

// The bag (design 6.1): a pure reducer, and the only code that reads or writes the stored shape.
// BagProvider owns the side effects. Name, area, note and handover are never part of BagState, so
// they can't reach storage (design 11.2).

export interface BagState {
  v: 1;
  /** Piece codes in the order they were added, unique, at most MAX_ITEMS. */
  items: string[];
  /** An occasion slug, or "other". */
  occasion: string | null;
  functionDate: IsoDate | null;
  collectDate: IsoDate | null;
  returnDate: IsoDate | null;
}

export type BagAction =
  | { type: "ADD"; code: string }
  | { type: "ADD_MANY"; codes: string[] }
  | { type: "REMOVE"; code: string }
  | { type: "SET_OCCASION"; slug: string | null }
  | { type: "SET_FUNCTION_DATE"; date: IsoDate | null; today: IsoDate }
  | { type: "SET_COLLECT"; date: IsoDate | null }
  | { type: "SET_RETURN"; date: IsoDate | null }
  | { type: "CLEAR" }
  | { type: "HYDRATE"; state: BagState };

export const BAG_KEY = "jw.bag.v1";
export const MAX_ITEMS = 20;
export const OTHER_OCCASION = "other";

export const EMPTY_BAG: BagState = { v: 1, items: [], occasion: null, functionDate: null, collectDate: null, returnDate: null };

export function bagReducer(state: BagState, action: BagAction): BagState {
  switch (action.type) {
    case "ADD":
      if (state.items.includes(action.code) || state.items.length >= MAX_ITEMS) return state;
      return { ...state, items: [...state.items, action.code] };
    case "ADD_MANY": {
      const items = [...state.items];
      for (const code of action.codes) {
        if (items.length >= MAX_ITEMS) break;
        if (!items.includes(code)) items.push(code);
      }
      return items.length === state.items.length ? state : { ...state, items };
    }
    case "REMOVE":
      return state.items.includes(action.code) ? { ...state, items: state.items.filter((c) => c !== action.code) } : state;
    case "SET_OCCASION":
      return state.occasion === action.slug ? state : { ...state, occasion: action.slug };
    case "SET_FUNCTION_DATE": {
      // Collect and return move with the function date while they are empty or still the defaults
      // of the previous function date. Dates the visitor picked by hand stay (design 6.1).
      const before = state.functionDate === null ? null : defaultDates(state.functionDate, action.today);
      const after = action.date === null ? null : defaultDates(action.date, action.today);
      const follows = (current: IsoDate | null, previous: IsoDate | undefined) => current === null || current === previous;
      return {
        ...state,
        functionDate: action.date,
        collectDate: follows(state.collectDate, before?.collect) ? (after?.collect ?? null) : state.collectDate,
        returnDate: follows(state.returnDate, before?.ret) ? (after?.ret ?? null) : state.returnDate,
      };
    }
    case "SET_COLLECT":
      return { ...state, collectDate: action.date };
    case "SET_RETURN":
      return { ...state, returnDate: action.date };
    case "CLEAR":
      return EMPTY_BAG;
    case "HYDRATE":
      return action.state;
  }
}

/** The only writer of BAG_KEY: exactly these six fields, nothing else (design 6.1). */
export function serializeBag(state: BagState): string {
  const { items, occasion, functionDate, collectDate, returnDate } = state;
  return JSON.stringify({ v: 1, items, occasion, functionDate, collectDate, returnDate });
}

export interface ParsedBag {
  state: BagState;
  /** Well-formed codes that are no longer in the catalog; shown once as copy.storageNotice. */
  dropped: number;
  /** The stored value had the wrong shape. The caller removes the key. */
  malformed: boolean;
}

/**
 * Reads a stored bag defensively (design 6.1). A wrong shape gives an empty bag; unknown codes are
 * dropped and counted; an unknown occasion or a bad date becomes null; a function date before
 * today clears all three dates.
 */
export function parseBag(raw: string | null, catalog: Catalog, today: IsoDate): ParsedBag {
  const empty = (malformed: boolean): ParsedBag => ({ state: EMPTY_BAG, dropped: 0, malformed });
  if (raw === null) return empty(false);
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return empty(true);
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) return empty(true);
  const data = value as Record<string, unknown>;
  if (data.v !== 1) return empty(true);
  const { items } = data;
  if (!Array.isArray(items) || items.length > MAX_ITEMS) return empty(true);
  if (!items.every((code): code is string => typeof code === "string" && CODE_RE.test(code))) return empty(true);

  const known = new Set(catalog.pieces.map((p) => p.code));
  const kept: string[] = [];
  let dropped = 0;
  for (const code of items) {
    if (!known.has(code)) dropped++;
    else if (!kept.includes(code)) kept.push(code);
  }

  const slugs = new Set(catalog.occasions.map((o) => o.slug));
  const occasion = typeof data.occasion === "string" && (data.occasion === OTHER_OCCASION || slugs.has(data.occasion)) ? data.occasion : null;
  const date = (field: unknown): IsoDate | null => (isIsoDate(field) ? field : null);
  let functionDate = date(data.functionDate);
  let collectDate = date(data.collectDate);
  let returnDate = date(data.returnDate);
  if (functionDate !== null && functionDate < today) {
    functionDate = null;
    collectDate = null;
    returnDate = null;
  }
  return { state: { v: 1, items: kept, occasion, functionDate, collectDate, returnDate }, dropped, malformed: false };
}
