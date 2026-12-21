import { site } from "../../config/catalog";
import { copy } from "../../lib/copy";
import { cx } from "../../lib/cx";
import { estimateRows } from "../../lib/estimate";
import { formatINR } from "../../lib/money";
import { useBag } from "../../state/bag-context";

// The estimate panel (design 6.3), a receipt on a sandal card: rent for the rental period (or the
// minimum), extra days, each set price, then the estimated rent in bold, the refundable deposit,
// the advance, and the note that WhatsApp confirms the final amount. Dotted leaders join each
// label to its amount; a set saving is emerald (5.67:1 on sandal) with a minus sign, so the colour
// never carries the meaning alone.

export function Estimate({ className }: { className?: string }) {
  const { estimate } = useBag();
  const rows = estimateRows(estimate, site.booking);
  return (
    <section aria-label={copy.bag.estimate.title} className={cx("estimate", className)}>
      <p aria-hidden="true" className="t-label text-ink-2">
        {copy.bag.estimate.title}
      </p>
      <dl className="estimate-rows">
        {rows.map((row) => (
          <div key={row.key} className="estimate-row" data-kind={row.kind}>
            <dt>{row.label}</dt>
            <dd>{row.kind === "saving" ? `\u2212${formatINR(row.amount)}` : formatINR(row.amount)}</dd>
          </div>
        ))}
      </dl>
      <p className="t-small mt-s4 text-ink-2">{copy.bag.estimateNote}</p>
    </section>
  );
}
