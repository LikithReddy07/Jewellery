import { catalog } from "../config/catalog";
import { CollectionCard } from "../components/catalogue/CollectionCard";
import { HeaderBand } from "../components/layout/HeaderBand";
import { copy, plural } from "../lib/copy";
import { cx } from "../lib/cx";

// The collections index (design 1.10): a lookbook, not a grid.
// - Laptop: rows of two collections in `order`. Rows alternate a 7-column and a 5-column card and
//   swap sides every row (7 + 5, then 5 + 7); the 5-column card starts 128px lower, so the page
//   reads as a staggered spread. A last row with one collection holds a 7-column card on the
//   row's start side.
// - Tablet: two equal cards per row, every second one 64px lower.
// - Phone: one full-width arch card per collection.

/** Grid placement for the card at `i`: the tablet stagger, then the laptop spans and stagger. */
function placement(i: number, count: number): { className: string; wide: boolean } {
  const row = Math.floor(i / 2);
  const first = i % 2 === 0;
  const alone = first && i === count - 1;
  const wide = alone || (row % 2 === 0 ? first : !first);
  return {
    wide,
    className: cx(!first && "md:mt-s10", wide ? "lg:col-span-7 lg:mt-0" : "lg:col-span-5 lg:mt-s13", alone && "lg:col-start-1"),
  };
}

export default function CollectionsPage() {
  const { collections } = catalog;
  return (
    <>
      <HeaderBand tall kicker={copy.nav.collections} title={plural(collections.length, ...copy.collections.count)} sub={copy.pages.collectionsSub} />
      <section data-surface="light" className="surface-ivory overflow-hidden">
        {/* The accent glows reach past the content column; the section keeps them off the scroll width. */}
        <ol className="wrap grid gap-y-s11 pb-s12 pt-s11 md:grid-cols-2 md:gap-x-s5 md:gap-y-s12 lg:grid-cols-12 lg:gap-x-s6 lg:gap-y-s12 lg:pb-s14 lg:pt-s13">
          {collections.map((c, i) => {
            const { className, wide } = placement(i, collections.length);
            return (
              <li key={c.slug} className={className}>
                <CollectionCard collection={c} index={i + 1} wide={wide} />
              </li>
            );
          })}
        </ol>
      </section>
    </>
  );
}
