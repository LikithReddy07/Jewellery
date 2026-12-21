import { useId } from "react";
import { copy } from "../../lib/copy";
import { cx } from "../../lib/cx";
import { SORTS, type Sort } from "../../lib/filters";
import { IconChevronDown } from "../ui/icons";

// The laptop sort control (design 1.10 Collection): a native select in a pill, so the keyboard and
// screen readers get the platform's own control. `newest` is listed only where the page offers it.

interface SortSelectProps {
  sorts: readonly Sort[];
  value: Sort;
  onChange(sort: Sort): void;
  className?: string;
}

export function SortSelect({ sorts, value, onChange, className }: SortSelectProps) {
  const id = `sort-${useId().replace(/:/g, "")}`;
  return (
    <div className={cx("items-center gap-s3", className)}>
      <label htmlFor={id} className="t-small text-ink-2">
        {copy.filters.sort}
      </label>
      <span className="relative inline-flex items-center">
        <select
          id={id}
          value={value}
          className="sort-select"
          onChange={(e) => {
            // Only the listed values, even if the DOM was edited.
            const next = SORTS.find((s) => s === e.target.value);
            if (next && sorts.includes(next)) onChange(next);
          }}
        >
          {sorts.map((s) => (
            <option key={s} value={s}>
              {copy.filters.sorts[s]}
            </option>
          ))}
        </select>
        <IconChevronDown size={16} className="pointer-events-none absolute right-s4 text-ink-2" />
      </span>
    </div>
  );
}
