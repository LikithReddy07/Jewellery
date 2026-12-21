import { createContext, useContext } from "react";
import type { SaveResult } from "./saved-store";

// The saved-pieces API (design 3.3).

export interface SavedContextValue {
  /** Codes in the order they were saved. */
  codes: readonly string[];
  count: number;
  has(code: string): boolean;
  /** "full" at 100 saved pieces: nothing changes and the saved.full toast shows. */
  toggle(code: string): SaveResult;
}

export const SavedContext = createContext<SavedContextValue | null>(null);

export function useSaved(): SavedContextValue {
  const value = useContext(SavedContext);
  if (!value) throw new Error("useSaved() must be used inside <SavedProvider>.");
  return value;
}
