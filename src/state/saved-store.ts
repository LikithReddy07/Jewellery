import type { Catalog } from "../config/content.types.ts";
import { CODE_RE } from "../lib/codes.ts";

// Saved pieces (design 3.3, 6.1): pure, and the only code that reads or writes the stored shape.
// SavedProvider owns the side effects. Only piece codes are stored, never anything about the visitor.

export interface SavedState {
  v: 1;
  /** Piece codes in the order they were saved, unique, at most MAX_SAVED. */
  codes: string[];
}

export type SaveResult = "saved" | "removed" | "full";

export const SAVED_KEY = "jw.saved.v1";
export const MAX_SAVED = 100;

export const EMPTY_SAVED: SavedState = { v: 1, codes: [] };

/**
 * Saves or unsaves one code. At MAX_SAVED codes a new save is refused and the state comes back
 * unchanged, so the heart stays empty; removing always works (design 3.3, 11.1).
 */
export function toggleSaved(state: SavedState, code: string): { state: SavedState; result: SaveResult } {
  if (state.codes.includes(code)) return { state: { v: 1, codes: state.codes.filter((c) => c !== code) }, result: "removed" };
  if (state.codes.length >= MAX_SAVED) return { state, result: "full" };
  return { state: { v: 1, codes: [...state.codes, code] }, result: "saved" };
}

/** The only writer of SAVED_KEY: exactly `v` and `codes`. */
export function serializeSaved(state: SavedState): string {
  return JSON.stringify({ v: 1, codes: state.codes });
}

export interface ParsedSaved {
  state: SavedState;
  /** Well-formed codes that are no longer in the catalog; shown once as copy.storageNotice. */
  dropped: number;
  /** The stored value had the wrong shape. The caller removes the key. */
  malformed: boolean;
}

/** Reads stored saves with the bag's rules (design 6.1): a wrong shape gives an empty list, unknown codes are dropped and counted. */
export function parseSaved(raw: string | null, catalog: Pick<Catalog, "pieces">): ParsedSaved {
  const empty = (malformed: boolean): ParsedSaved => ({ state: EMPTY_SAVED, dropped: 0, malformed });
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
  const { codes } = data;
  if (!Array.isArray(codes) || codes.length > MAX_SAVED) return empty(true);
  if (!codes.every((code): code is string => typeof code === "string" && CODE_RE.test(code))) return empty(true);

  const known = new Set(catalog.pieces.map((p) => p.code));
  const kept: string[] = [];
  let dropped = 0;
  for (const code of codes) {
    if (!known.has(code)) dropped++;
    else if (!kept.includes(code)) kept.push(code);
  }
  return { state: { v: 1, codes: kept }, dropped, malformed: false };
}
