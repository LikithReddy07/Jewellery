import data from "virtual:catalog";
import { copy, fill, plural } from "../lib/copy";
import { groupINR } from "../lib/money";
import type { Catalog, Collection, Look, Occasion, Piece } from "./content.types";

// The catalog the build validated (design 4.6), plus lookups and selectors. Content is checked at
// build time, so the app trusts it and needs no defensive checks.

export const catalog: Catalog = data;
export const site = catalog.site;

const piecesByCode = new Map(catalog.pieces.map((p) => [p.code, p]));
const piecesBySlug = new Map(catalog.pieces.map((p) => [p.slug, p]));
const collectionsBySlug = new Map(catalog.collections.map((c) => [c.slug, c]));
const occasionsBySlug = new Map(catalog.occasions.map((o) => [o.slug, o]));
const looksBySlug = new Map(catalog.looks.map((l) => [l.slug, l]));

export const pieceByCode = (code: string): Piece | undefined => piecesByCode.get(code);
export const pieceBySlug = (slug: string): Piece | undefined => piecesBySlug.get(slug);
export const collectionBySlug = (slug: string): Collection | undefined => collectionsBySlug.get(slug);
export const occasionBySlug = (slug: string): Occasion | undefined => occasionsBySlug.get(slug);
export const lookBySlug = (slug: string): Look | undefined => looksBySlug.get(slug);

/** copy.collection.stats: "6 pieces · from ₹349", or the bare count while a collection has no pieces (design 1.9). */
export function collectionStats(c: Collection): string {
  const n = c.pieceCodes.length;
  return c.minRent === null ? plural(n, ...copy.pieces.count) : fill(plural(n, ...copy.collection.stats), { min: groupINR(c.minRent) });
}

/** The home runway (design 2.4): featured collections in order, or all of them when none is featured, at most 8. */
export function runwayCollections(c: Catalog = catalog): Collection[] {
  const featured = c.collections.filter((x) => x.featured);
  return (featured.length > 0 ? featured : c.collections).slice(0, 8);
}
