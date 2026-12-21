import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Piece } from "../../config/content.types";
import { copy, plural } from "../../lib/copy";
import {
  FACETS,
  NO_FILTERS,
  activeCount,
  facetCounts,
  filterPieces,
  toggleValue,
  type FacetSet,
  type FilterState,
} from "../../lib/filters";
import { useUi } from "../../state/ui-context";
import { Button } from "../ui/Button";
import { Chip } from "../ui/Chip";
import { IconClose } from "../ui/icons";
import { IconButton } from "../ui/IconButton";
import { Sheet } from "../ui/Sheet";

// The phone and tablet filter sheet (design 1.10 Collection, review finding 8), its own lazy chunk.
// It edits a local draft: the chips, the counts and "Show {n} pieces" all follow the draft, and the
// page's URL doesn't change while it is open. "Show {n} pieces" closes the sheet through its
// history entry and applies the draft once that Back has landed (closeOverlay's onClosed), so the
// filter `replace` rewrites the page's own entry and never races the Back. Esc, the scrim, the
// close button and the device's Back discard the draft.

interface FilterSheetProps {
  /** The overlay's name on the stack. PieceBrowser owns it, so this chunk needs no static import. */
  name: string;
  /** Every piece on the page, before filters. */
  pieces: readonly Piece[];
  set: FacetSet;
  /** The applied state, from the URL. */
  state: FilterState;
  onApply(next: FilterState): void;
}

export default function FilterSheet({ name: FILTER_SHEET, pieces, set, state, onApply }: FilterSheetProps) {
  const { isOpen, closeOverlay } = useUi();
  const open = isOpen(FILTER_SHEET);
  const titleId = `filters-title-${useId().replace(/:/g, "")}`;
  const [draft, setDraft] = useState(state);

  // Each opening starts from what the page shows.
  const applied = useRef(state);
  applied.current = state;
  useLayoutEffect(() => {
    if (open) setDraft(applied.current);
  }, [open]);

  const counts = useMemo(() => facetCounts(pieces, draft.filters, set), [pieces, draft.filters, set]);
  const shown = useMemo(() => filterPieces(pieces, draft.filters).length, [pieces, draft.filters]);
  const facets = FACETS.filter((f) => set.options[f].length > 0);

  const show = () => {
    const next = draft;
    closeOverlay(FILTER_SHEET, { onClosed: () => onApply(next) });
  };

  return (
    <Sheet
      name={FILTER_SHEET}
      side="bottom"
      surface="ivory"
      labelledBy={titleId}
      className="filter-sheet"
      footer={
        <div className="filter-sheet-footer">
          <Button surface="light" block onClick={show}>
            {plural(shown, ...copy.filters.show)}
          </Button>
        </div>
      }
    >
      <div data-surface="light" className="flex min-h-0 flex-1 flex-col">
        <span aria-hidden="true" className="sheet-handle" />
        <div className="filter-sheet-head">
          <h2 id={titleId} className="t-heading text-ink">
            {copy.filters.title}
          </h2>
          <IconButton label={copy.filters.close} tone="light" className="-mr-s2" onClick={() => closeOverlay(FILTER_SHEET)}>
            <IconClose size={24} />
          </IconButton>
        </div>

        <div className="filter-sheet-body">
          {facets.map((facet) => (
            <fieldset key={facet} className="filter-group">
              <legend className="t-label text-ink-2">{copy.filters.facets[facet]}</legend>
              <ul className="mt-s3 flex flex-wrap gap-s2">
                {set.options[facet].map((o) => {
                  const on = draft.filters[facet].includes(o.value);
                  const n = counts[facet][o.value] ?? 0;
                  return (
                    <li key={o.value}>
                      <Chip
                        selected={on}
                        count={n}
                        disabled={!on && n === 0}
                        onClick={() => setDraft((d) => ({ ...d, filters: toggleValue(d.filters, facet, o.value, set) }))}
                      >
                        {o.label}
                      </Chip>
                    </li>
                  );
                })}
              </ul>
            </fieldset>
          ))}

          <fieldset className="filter-group">
            <legend className="t-label text-ink-2">{copy.filters.sort}</legend>
            <div className="mt-s2">
              {set.sorts.map((s) => (
                <label key={s} className="radio-row">
                  <input type="radio" name={`${titleId}-sort`} value={s} checked={draft.sort === s} onChange={() => setDraft((d) => ({ ...d, sort: s }))} />
                  <span className="t-body text-ink">{copy.filters.sorts[s]}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <button
            type="button"
            className="link-light t-small mt-s5 inline-flex min-h-[44px] items-center disabled:opacity-40"
            disabled={activeCount(draft.filters) === 0}
            onClick={() => setDraft((d) => ({ ...d, filters: NO_FILTERS }))}
          >
            {copy.filters.clearAll}
          </button>
        </div>
      </div>
    </Sheet>
  );
}
