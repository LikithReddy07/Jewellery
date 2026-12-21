import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { catalog } from "../../config/catalog";
import type { Piece } from "../../config/content.types";
import { copy } from "../../lib/copy";
import {
  FILTER_KEYS,
  NO_FILTERS,
  activeCount,
  buildFacetSet,
  facetCounts,
  filterParams,
  filterPieces,
  parseFilters,
  sameFilterState,
  sortPieces,
  type Facet,
  type FilterState,
} from "../../lib/filters";
import { LAPTOP, useMediaQuery } from "../../lib/useMediaQuery";
import { useUi } from "../../state/ui-context";
import { Button } from "../ui/Button";
import { EmptyState } from "../ui/EmptyState";
import { Notice } from "../ui/Notice";
import { FilterBar } from "./FilterBar";
import { gridColumns, storyTileCount } from "./grid-layout";
import { PieceGrid } from "./PieceGrid";

// A page's pieces with filters and sort kept in the URL (design 2.3, 2.4): the collection page and
// the occasion page. Render it as the first child of the grid section, so the bar sticks inside it.
// - The URL is the state. Filter changes `replace` the entry, so Back leaves the page instead of
//   undoing chips one by one.
// - Values outside the allowlist or this page's facet set are not applied: the URL is rewritten
//   without them and a notice says so until the next filter change. Nothing is dropped silently.
// - Keys the grid doesn't read are kept as they are.

const SHEET = "filters";
const NO_EXCLUDE: readonly Facet[] = [];

const loadSheet = () => import("./FilterSheet");
const LazyFilterSheet = lazy(loadSheet);

/** `search` with the filter keys replaced by `state`, in a fixed order, with readable commas. */
function searchWith(search: string, state: FilterState): string {
  const rest = new URLSearchParams(search);
  for (const key of FILTER_KEYS) rest.delete(key);
  const parts = [rest.toString(), ...filterParams(state).map(([key, value]) => `${key}=${value}`)].filter((part) => part !== "");
  return parts.length > 0 ? `?${parts.join("&")}` : "";
}

interface PieceBrowserProps {
  /** Every piece on the page, in catalog order. Keep the array stable (useMemo). */
  pieces: readonly Piece[];
  /** Facets this page doesn't offer (the occasion page has no Occasion facet). Keep it stable. */
  exclude?: readonly Facet[];
  /** The collection story for the story tile. */
  story?: string | null;
  /** Adding from an occasion page fills the bag's occasion while it is empty (design 6.9). */
  occasion?: string;
}

export function PieceBrowser({ pieces, exclude = NO_EXCLUDE, story = null, occasion }: PieceBrowserProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { openOverlay, closeOverlay, isOpen } = useUi();
  const laptop = useMediaQuery(LAPTOP);

  const set = useMemo(() => buildFacetSet(pieces, catalog.occasions, exclude), [pieces, exclude]);
  const parsed = useMemo(() => parseFilters(new URLSearchParams(location.search), set), [location.search, set]);
  const { state } = parsed;
  const [dropped, setDropped] = useState(false);

  const write = useCallback(
    (next: FilterState) => navigate({ pathname: location.pathname, search: searchWith(location.search, next), hash: location.hash }, { replace: true }),
    [navigate, location.pathname, location.search, location.hash],
  );

  useEffect(() => {
    if (!parsed.dropped) return;
    setDropped(true);
    write(parsed.state);
  }, [parsed, write]);

  const change = useCallback(
    (next: FilterState) => {
      setDropped(false);
      if (!sameFilterState(next, state)) write(next);
    },
    [state, write],
  );

  const shown = useMemo(() => sortPieces(filterPieces(pieces, state.filters), state.sort), [pieces, state]);
  const counts = useMemo(() => facetCounts(pieces, state.filters, set), [pieces, state.filters, set]);
  const filtered = activeCount(state.filters) > 0;
  const hasBar = pieces.length >= 2;
  // From the unfiltered page, so the columns stay put while filtering.
  const columns = gridColumns(pieces.length, story ? storyTileCount(pieces.length) : 0);

  // The sheet belongs to phones and tablets: a turn to laptop width closes it.
  const sheetOpen = isOpen(SHEET);
  useEffect(() => {
    if (laptop && sheetOpen) closeOverlay(SHEET);
  }, [laptop, sheetOpen, closeOverlay]);

  // Its chunk loads when the browser is idle, or on the first sign the button may be used.
  const prefetchSheet = useCallback(() => {
    loadSheet().catch(() => undefined);
  }, []);
  useEffect(() => {
    if (laptop || !hasBar) return undefined;
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(prefetchSheet, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const t = window.setTimeout(prefetchSheet, 1500);
    return () => window.clearTimeout(t);
  }, [laptop, hasBar, prefetchSheet]);

  const [sheetMounted, setSheetMounted] = useState(false);
  const openSheet = () => {
    setSheetMounted(true);
    // A failed load opens nothing; the button stays where it was.
    loadSheet().then(
      () => openOverlay({ name: SHEET, kind: "base" }),
      () => undefined,
    );
  };

  return (
    <>
      {hasBar && (
        <FilterBar
          set={set}
          state={state}
          counts={counts}
          shown={shown.length}
          onChange={change}
          onOpenSheet={openSheet}
          onPrefetchSheet={prefetchSheet}
          sheetOpen={sheetOpen}
        />
      )}
      <div className="wrap pb-s12 pt-s7 lg:pb-s13 lg:pt-s9">
        {dropped && (
          <Notice live className="mb-s7">
            {copy.filters.dropped}
          </Notice>
        )}
        {shown.length > 0 ? (
          <PieceGrid pieces={shown} story={filtered ? null : story} columns={columns} occasion={occasion} />
        ) : (
          <EmptyState
            motif="kolam"
            className="py-s8"
            title={copy.filters.empty.title}
            body={copy.filters.empty.body}
            actions={
              <Button surface="light" onClick={() => change({ ...state, filters: NO_FILTERS })}>
                {copy.filters.clear}
              </Button>
            }
          />
        )}
      </div>
      {sheetMounted && (
        <Suspense fallback={null}>
          <LazyFilterSheet name={SHEET} pieces={pieces} set={set} state={state} onApply={change} />
        </Suspense>
      )}
    </>
  );
}
