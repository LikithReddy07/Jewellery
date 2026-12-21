import type { Catalog, Piece } from "../config/content.types.ts";
import { PIECE_TYPES, STONE_LABELS, STONES, STYLE_LABELS, STYLES, TYPE_LABELS } from "../config/vocab.ts";

// Filters and sort for the collection and occasion grids, and the piece page's pairings (design
// 2.3, 2.4). Pure: the pages keep the state in the URL, and verification checks these functions
// with throwaway scripts.
//
// - Values within a facet combine with OR, facets combine with AND.
// - A page offers only the values its own pieces have, and only facets that can narrow the set.
// - Every value shows how many pieces would match if it were added (facetCounts).
// - Booked-out pieces always sort after available ones.

export const FACETS = ["type", "style", "stone", "price", "occasion"] as const;
export type Facet = (typeof FACETS)[number];

export const SORTS = ["featured", "price-asc", "price-desc", "newest"] as const;
export type Sort = (typeof SORTS)[number];

/** Every URL key the grid reads (design 2.3). Other keys are left as they are. */
export const FILTER_KEYS: readonly string[] = [...FACETS, "sort"];

/** Price bands on rent (design 2.4). Rents are whole rupees. */
export const PRICE_BANDS = [
  { value: "under-500", label: "Under ₹500" },
  { value: "500-999", label: "₹500–999" },
  { value: "1000-2499", label: "₹1,000–2,499" },
  { value: "2500-plus", label: "₹2,500+" },
] as const;

export type PriceBand = (typeof PRICE_BANDS)[number]["value"];

export function priceBand(rent: number): PriceBand {
  if (rent < 500) return "under-500";
  if (rent <= 999) return "500-999";
  if (rent <= 2499) return "1000-2499";
  return "2500-plus";
}

/** Selected values per facet, in the facet's own order. */
export type Filters = Readonly<Record<Facet, readonly string[]>>;

export interface FilterState {
  filters: Filters;
  sort: Sort;
}

export const NO_FILTERS: Filters = { type: [], style: [], stone: [], price: [], occasion: [] };
export const DEFAULT_FILTER_STATE: FilterState = { filters: NO_FILTERS, sort: "featured" };

export interface FacetOption {
  value: string;
  label: string;
}

/** What one page offers. A facet with no options is not shown, and its URL values are dropped. */
export interface FacetSet {
  options: Readonly<Record<Facet, readonly FacetOption[]>>;
  sorts: readonly Sort[];
}

function valuesOf(piece: Piece, facet: Facet): readonly string[] {
  switch (facet) {
    case "type":
      return [piece.type];
    case "style":
      return piece.styles;
    case "stone":
      return piece.stones;
    case "price":
      return [priceBand(piece.rent)];
    case "occasion":
      return piece.matchedOccasions;
  }
}

/**
 * The facets and sorts for a page's pieces. Only values present in the set are offered, so there
 * are no dead options (design 2.4), and a facet whose one value every piece has is left out,
 * because choosing it would change nothing. `newest` needs at least 2 pieces with an `addedOn`.
 */
export function buildFacetSet(
  pieces: readonly Piece[],
  occasions: ReadonlyArray<{ slug: string; name: string }>,
  exclude: readonly Facet[] = [],
): FacetSet {
  const all: Record<Facet, FacetOption[]> = {
    type: PIECE_TYPES.map((v) => ({ value: v, label: TYPE_LABELS[v] })),
    style: STYLES.map((v) => ({ value: v, label: STYLE_LABELS[v] })),
    stone: STONES.map((v) => ({ value: v, label: STONE_LABELS[v] })),
    price: PRICE_BANDS.map((b) => ({ value: b.value, label: b.label })),
    occasion: occasions.map((o) => ({ value: o.slug, label: o.name })),
  };
  const options = { type: [], style: [], stone: [], price: [], occasion: [] } as Record<Facet, FacetOption[]>;
  for (const facet of FACETS) {
    if (exclude.includes(facet)) continue;
    const present = new Set(pieces.flatMap((p) => valuesOf(p, facet)));
    const offered = all[facet].filter((o) => present.has(o.value));
    const narrows = offered.length > 1 || (offered.length === 1 && pieces.some((p) => !valuesOf(p, facet).includes(offered[0].value)));
    if (narrows) options[facet] = offered;
  }
  const dated = pieces.filter((p) => p.addedOn !== undefined).length;
  return { options, sorts: SORTS.filter((s) => s !== "newest" || dated >= 2) };
}

/** True when the piece passes every active facet except `skip`. */
function passes(piece: Piece, filters: Filters, skip?: Facet): boolean {
  return FACETS.every((facet) => {
    const wanted = filters[facet];
    if (facet === skip || wanted.length === 0) return true;
    return valuesOf(piece, facet).some((v) => wanted.includes(v));
  });
}

export function filterPieces(pieces: readonly Piece[], filters: Filters): Piece[] {
  return pieces.filter((p) => passes(p, filters));
}

const byName = (a: Piece, b: Piece): number => a.name.localeCompare(b.name, "en");
const byOrder = (a: Piece, b: Piece): number => a.order - b.order || byName(a, b);

/**
 * - featured: by `order`, then name (the catalog's own order);
 * - price-asc / price-desc: by rent, then `order`;
 * - newest: by `addedOn`, newest first, with missing dates last, then `order`.
 * Booked-out pieces always come after available ones.
 */
export function sortPieces(pieces: readonly Piece[], sort: Sort): Piece[] {
  const compare = (a: Piece, b: Piece): number => {
    if (a.available !== b.available) return a.available ? -1 : 1;
    switch (sort) {
      case "featured":
        return byOrder(a, b);
      case "price-asc":
        return a.rent - b.rent || byOrder(a, b);
      case "price-desc":
        return b.rent - a.rent || byOrder(a, b);
      case "newest":
        if (a.addedOn === b.addedOn) return byOrder(a, b);
        if (a.addedOn === undefined) return 1;
        if (b.addedOn === undefined) return -1;
        return a.addedOn < b.addedOn ? 1 : -1;
    }
  };
  return [...pieces].sort(compare);
}

export type FacetCounts = Readonly<Record<Facet, Readonly<Record<string, number>>>>;

/**
 * How many pieces each offered value would show if it were added (design 2.4): the count applies
 * every other active facet, but not the value's own facet, so ticking a second value in a facet
 * adds to the result as OR promises.
 */
export function facetCounts(pieces: readonly Piece[], filters: Filters, set: FacetSet): FacetCounts {
  const out = {} as Record<Facet, Record<string, number>>;
  for (const facet of FACETS) {
    const pool = pieces.filter((p) => passes(p, filters, facet));
    const counts: Record<string, number> = {};
    for (const option of set.options[facet]) counts[option.value] = pool.filter((p) => valuesOf(p, facet).includes(option.value)).length;
    out[facet] = counts;
  }
  return out;
}

/** The part of URLSearchParams the parser needs, so this module stays free of DOM types. */
export interface ParamSource {
  getAll(name: string): string[];
}

export interface ParsedFilters {
  state: FilterState;
  /** Something in the URL was outside the allowlist or this page's facet set, and was not applied. */
  dropped: boolean;
}

/**
 * Reads the filter params (design 2.3): comma-separated values, checked against the page's facet
 * set. A value outside it, an empty value, or a sort the page doesn't offer is not applied and sets
 * `dropped`, so the page can rewrite the URL and say so. Repeated keys are read together.
 */
export function parseFilters(params: ParamSource, set: FacetSet): ParsedFilters {
  let dropped = false;
  const filters = { ...NO_FILTERS } as Record<Facet, readonly string[]>;
  for (const facet of FACETS) {
    const raw = params.getAll(facet);
    if (raw.length === 0) continue;
    const offered = set.options[facet].map((o) => o.value);
    const wanted = new Set<string>();
    for (const token of raw.join(",").split(",")) {
      if (offered.includes(token)) wanted.add(token);
      else dropped = true;
    }
    filters[facet] = offered.filter((v) => wanted.has(v));
  }
  let sort: Sort = "featured";
  const sorts = params.getAll("sort");
  if (sorts.length === 1 && (set.sorts as readonly string[]).includes(sorts[0])) sort = sorts[0] as Sort;
  else if (sorts.length > 0) dropped = true;
  return { state: { filters, sort }, dropped };
}

/**
 * The state as URL pairs, in a fixed order, with the default sort left out. Every value is an
 * allowlisted slug ([a-z0-9-]), so the pairs need no encoding and the commas stay readable.
 */
export function filterParams(state: FilterState): Array<[string, string]> {
  const pairs: Array<[string, string]> = [];
  for (const facet of FACETS) if (state.filters[facet].length > 0) pairs.push([facet, state.filters[facet].join(",")]);
  if (state.sort !== "featured") pairs.push(["sort", state.sort]);
  return pairs;
}

/** Adds or removes one value, keeping the facet's own order. */
export function toggleValue(filters: Filters, facet: Facet, value: string, set: FacetSet): Filters {
  const current = filters[facet];
  const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
  const order = set.options[facet].map((o) => o.value);
  return { ...filters, [facet]: order.filter((v) => next.includes(v)) };
}

/** The number of selected values, shown on the phone's "Filter and sort" button. */
export function activeCount(filters: Filters): number {
  return FACETS.reduce((n, facet) => n + filters[facet].length, 0);
}

export function sameFilterState(a: FilterState, b: FilterState): boolean {
  return a.sort === b.sort && FACETS.every((f) => a.filters[f].length === b.filters[f].length && a.filters[f].every((v, i) => b.filters[f][i] === v));
}

/** The label of a selected value, for the active chips. */
export function optionLabel(set: FacetSet, facet: Facet, value: string): string {
  return set.options[facet].find((o) => o.value === value)?.label ?? value;
}

/** The piece page shows at most 4 pieces in each pairing row (design 2.4). */
export const PAIRING_MAX = 4;

/**
 * "Complete the look" (design 2.4): the piece's `pairsWith` codes in their listed order, then the
 * other pieces of every look that holds it, in look order, then pieces from its collection with a
 * different type, by `order`. The piece itself, booked-out pieces and repeats are skipped. The
 * catalog keeps looks and pieces sorted by `order`, so its own order is the one these rules name.
 */
export function completeTheLook(piece: Piece, catalog: Pick<Catalog, "pieces" | "looks">): Piece[] {
  const byCode = new Map(catalog.pieces.map((p) => [p.code, p]));
  const seen = new Set<string>([piece.code]);
  const out: Piece[] = [];
  const offer = (code: string) => {
    if (out.length >= PAIRING_MAX || seen.has(code)) return;
    const candidate = byCode.get(code);
    if (!candidate || !candidate.available) return;
    seen.add(code);
    out.push(candidate);
  };
  piece.pairsWith.forEach(offer);
  for (const look of catalog.looks) if (look.pieces.includes(piece.code)) look.pieces.forEach(offer);
  for (const p of catalog.pieces) if (p.collection === piece.collection && p.type !== piece.type) offer(p.code);
  return out;
}

/** "More from {collection}" (design 2.4): up to 4 other pieces of its collection that "Complete the look" doesn't show, by `order`. */
export function moreFromCollection(piece: Piece, catalog: Pick<Catalog, "pieces">, shown: readonly Piece[]): Piece[] {
  const skip = new Set([piece.code, ...shown.map((p) => p.code)]);
  return catalog.pieces.filter((p) => p.collection === piece.collection && !skip.has(p.code)).slice(0, PAIRING_MAX);
}
