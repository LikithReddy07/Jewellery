import { createContext, useContext } from "react";
import type { IsoDate, Piece } from "../config/content.types";
import type { Estimate } from "../lib/estimate";
import type { BagState } from "./bag-store";

// The bag API (design 3.3): the stored state, its pieces and their estimate (6.3), and the actions.

export type AddResult = "added" | "in-bag" | "full" | "unavailable";

export interface AddOptions {
  /** Adding from an occasion or a look page fills the bag's occasion while it is still empty (design 6.9). */
  occasion?: string;
}

export interface BagContextValue {
  state: BagState;
  /** The bag's pieces, in the order they were added. */
  pieces: Piece[];
  /** Rent, extra days, set prices, deposit and advance for the bag's pieces and dates (design 6.3). */
  estimate: Estimate;
  count: number;
  has(code: string): boolean;
  add(code: string, options?: AddOptions): AddResult;
  /** Adds the codes that fit, in order, announces them once, and returns how many were added (for toasts.addedMany). */
  addMany(codes: readonly string[], options?: AddOptions): number;
  remove(code: string): void;
  setOccasion(slug: string | null): void;
  setFunctionDate(date: IsoDate | null): void;
  setCollectDate(date: IsoDate | null): void;
  setReturnDate(date: IsoDate | null): void;
  clear(): void;
}

export const BagContext = createContext<BagContextValue | null>(null);

export function useBag(): BagContextValue {
  const value = useContext(BagContext);
  if (!value) throw new Error("useBag() must be used inside <BagProvider>.");
  return value;
}
