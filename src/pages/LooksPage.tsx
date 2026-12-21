import { catalog } from "../config/catalog";
import { LooksPattern } from "../components/catalogue/LookCard";
import { HeaderBand } from "../components/layout/HeaderBand";
import { copy } from "../lib/copy";

// The looks index (design 1.10): the home looks pattern in groups of four (a tall 7-column card,
// two stacked on the right, then one full-width card), each with its price line from lookOffer(),
// the one function every look surface uses (design 6.10). Two equal columns on tablets, stacked on
// phones (review finding 31).

export default function LooksPage() {
  return (
    <>
      <HeaderBand tall kicker={copy.nav.looks} title={copy.looks.title} sub={copy.looks.sub} />
      <section data-surface="light" className="surface-ivory">
        <div className="wrap pb-s12 pt-s11 lg:pb-s14 lg:pt-s13">
          <LooksPattern looks={catalog.looks} />
        </div>
      </section>
    </>
  );
}
