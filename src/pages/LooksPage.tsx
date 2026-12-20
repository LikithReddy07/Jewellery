import { catalog, occasionBySlug } from "../config/catalog";
import type { Look } from "../config/content.types";
import { HeaderBand } from "../components/layout/HeaderBand";
import { PageLink } from "../components/ui/PageLink";
import { Picture } from "../components/ui/Picture";
import { copy } from "../lib/copy";
import { SIZES } from "../lib/images";
import { lookOffer, offerHeadline } from "../lib/looks";

// The looks index (design 1.10). Every look with its offer from lookOffer(), the one function every
// look surface uses (design 6.10); the catalogue increment lays them out in the home looks pattern.

const offerLine = (look: Look): string => offerHeadline(look, lookOffer(look, catalog));

export default function LooksPage() {
  return (
    <>
      <HeaderBand kicker={copy.nav.looks} title={copy.looks.title} sub={copy.looks.sub} />
      <section data-surface="light" className="surface-ivory">
        <ul className="wrap grid gap-s11 py-s11 md:grid-cols-2 md:gap-x-s6 lg:py-s13">
          {catalog.looks.map((l) => (
            <li key={l.slug}>
              <PageLink to={`/${l.path}`} className="group block">
                <Picture photo={l.cover} sizes={SIZES.collectionCard} className="arch block aspect-[4/5] w-full max-w-[520px]" />
                <p className="t-label mt-s6 text-maroon-ink">{occasionBySlug(l.occasion)?.name}</p>
                <h2 className="t-title mt-s3 text-ink">{l.name}</h2>
                <p className="t-body mt-s3 max-w-[44ch] text-ink-2">{l.story}</p>
                <p className="t-price mt-s4 text-ink">{offerLine(l)}</p>
              </PageLink>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
