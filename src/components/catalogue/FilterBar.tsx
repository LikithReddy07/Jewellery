import { useId, useLayoutEffect, useRef } from "react";
import { copy, fill, plural } from "../../lib/copy";
import { cx } from "../../lib/cx";
import {
  FACETS,
  NO_FILTERS,
  activeCount,
  optionLabel,
  toggleValue,
  type Facet,
  type FacetCounts,
  type FacetSet,
  type FilterState,
} from "../../lib/filters";
import { useCalmMotion } from "../../lib/motion";
import { useDisclosure } from "../../lib/useDisclosure";
import { headerVisibility } from "../layout/header-events";
import { Chip } from "../ui/Chip";
import { IconChevronDown, IconClose, IconFilter } from "../ui/icons";
import { SortSelect } from "./SortSelect";

// The filter bar (design 1.10 Collection, 2.3, 2.4), sticky at the top of the grid section.
// - Laptop: Type ▾, Style ▾, Stone ▾, Price ▾ and Occasion ▾ popovers that apply each chip at once,
//   the result count, a Sort select, and a row of the active chips with × and "Clear all". It sticks
//   under the laptop header.
// - Phone and tablet: one "Filter and sort" button that opens the sheet (FilterSheet), and the
//   count. It sticks under the phone header while that shows and at the top edge while it is
//   tucked away. The header reports each change (header-events.ts); the bar switches its `top`
//   and glides from where it was to where it now sticks with the header's own 220ms curve, so the
//   two never overlap and nothing animates `top`. A bar that isn't stuck doesn't move at all.

interface FilterBarProps {
  set: FacetSet;
  state: FilterState;
  counts: FacetCounts;
  /** How many pieces the grid shows. */
  shown: number;
  onChange(next: FilterState): void;
  onOpenSheet(): void;
  /** Starts loading the sheet's chunk, on the first sign the button may be used. */
  onPrefetchSheet(): void;
  sheetOpen: boolean;
}

const offered = (set: FacetSet) => FACETS.filter((f) => set.options[f].length > 0);

function FacetPopover({ facet, set, state, counts, onToggle }: { facet: Facet; set: FacetSet; state: FilterState; counts: FacetCounts; onToggle(facet: Facet, value: string): void }) {
  const id = `filter-${facet}-${useId().replace(/:/g, "")}`;
  const d = useDisclosure();
  const selected = state.filters[facet];
  return (
    <div ref={d.region} className="relative" onBlur={d.onBlur}>
      <button
        ref={d.button}
        type="button"
        className={cx("filter-button", d.open && "is-open")}
        data-active={selected.length > 0 || undefined}
        aria-expanded={d.open}
        aria-controls={id}
        onClick={d.toggle}
      >
        {copy.filters.facets[facet]}
        {selected.length > 0 && <span className="filter-button-count">{selected.length}</span>}
        <IconChevronDown size={16} className="filter-chevron" />
      </button>
      <div id={id} className="filter-popover" data-open={d.open || undefined}>
        <ul className="flex flex-wrap gap-s2" aria-label={copy.filters.facets[facet]}>
          {set.options[facet].map((o) => {
            const on = selected.includes(o.value);
            const n = counts[facet][o.value] ?? 0;
            return (
              <li key={o.value}>
                <Chip selected={on} count={n} disabled={!on && n === 0} onClick={() => onToggle(facet, o.value)}>
                  {o.label}
                </Chip>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

export function FilterBar({ set, state, counts, shown, onChange, onOpenSheet, onPrefetchSheet, sheetOpen }: FilterBarProps) {
  const bar = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLUListElement>(null);
  const firstFacet = useRef<HTMLDivElement>(null);
  const calm = useCalmMotion();
  const calmRef = useRef(calm);
  calmRef.current = calm;
  const facets = offered(set);
  const active = activeCount(state.filters);

  // Follow the phone header (see the note at the top). Laptops never hide it, so nothing moves there.
  useLayoutEffect(() => {
    const el = bar.current;
    if (!el) return undefined;
    el.toggleAttribute("data-header-hidden", headerVisibility.hidden());
    return headerVisibility.subscribe((hidden) => {
      const before = el.getBoundingClientRect().top;
      el.toggleAttribute("data-header-hidden", hidden);
      const delta = before - el.getBoundingClientRect().top;
      if (calmRef.current || Math.abs(delta) < 1 || typeof el.animate !== "function") return;
      el.animate([{ transform: `translateY(${delta}px)` }, { transform: "translateY(0)" }], {
        duration: 220,
        easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
      });
    });
  }, []);

  // Removing an active chip removes its button; focus moves to the chip that takes its place.
  const pendingFocus = useRef<number | null>(null);
  useLayoutEffect(() => {
    const i = pendingFocus.current;
    if (i === null) return;
    pendingFocus.current = null;
    const buttons = row.current ? Array.from(row.current.querySelectorAll<HTMLButtonElement>("button")) : [];
    const target = buttons[Math.min(i, buttons.length - 1)] ?? firstFacet.current?.querySelector<HTMLButtonElement>("button");
    target?.focus();
  });

  const toggle = (facet: Facet, value: string) => onChange({ ...state, filters: toggleValue(state.filters, facet, value, set) });
  const chips = FACETS.flatMap((facet) => state.filters[facet].map((value) => ({ facet, value, label: optionLabel(set, facet, value) })));

  return (
    <div ref={bar} className="filter-bar" data-surface="light">
      <div className="wrap">
        <div className="flex min-h-[64px] items-center gap-s3 py-s2">
          {facets.length > 0 && (
            <div ref={firstFacet} className="hidden items-center gap-s2 lg:flex">
              {facets.map((facet) => (
                <FacetPopover key={facet} facet={facet} set={set} state={state} counts={counts} onToggle={toggle} />
              ))}
            </div>
          )}
          <button
            type="button"
            className="filter-trigger lg:hidden"
            aria-haspopup="dialog"
            aria-expanded={sheetOpen}
            onClick={onOpenSheet}
            onPointerEnter={onPrefetchSheet}
            onFocus={onPrefetchSheet}
            onTouchStart={onPrefetchSheet}
          >
            <IconFilter size={20} />
            <span>
              {copy.filters.title}
              {active > 0 && <span className="tabular-nums"> · {active}</span>}
            </span>
          </button>
          <p role="status" className="t-small ml-auto whitespace-nowrap text-ink-2">
            {plural(shown, ...copy.filters.showing)}
          </p>
          <SortSelect sorts={set.sorts} value={state.sort} onChange={(sort) => onChange({ ...state, sort })} className="hidden lg:flex" />
        </div>
        {chips.length > 0 && (
          <ul ref={row} className="hidden flex-wrap items-center gap-s2 pb-s4 lg:flex">
            {chips.map((chip, i) => (
              <li key={`${chip.facet}-${chip.value}`}>
                <button
                  type="button"
                  className="chip chip-light"
                  data-selected=""
                  aria-label={fill(copy.filters.remove, { label: chip.label })}
                  onClick={() => {
                    pendingFocus.current = i;
                    toggle(chip.facet, chip.value);
                  }}
                >
                  <span>{chip.label}</span>
                  <IconClose size={16} className="-mr-1" />
                </button>
              </li>
            ))}
            <li>
              <button
                type="button"
                className="link-light t-small inline-flex min-h-[44px] items-center px-s2"
                onClick={() => {
                  pendingFocus.current = Number.MAX_SAFE_INTEGER;
                  onChange({ ...state, filters: NO_FILTERS });
                }}
              >
                {copy.filters.clearAll}
              </button>
            </li>
          </ul>
        )}
      </div>
    </div>
  );
}
