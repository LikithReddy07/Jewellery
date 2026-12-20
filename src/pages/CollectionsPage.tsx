import { catalog, collectionStats } from "../config/catalog";
import { HeaderBand } from "../components/layout/HeaderBand";
import { IconArrowRight } from "../components/ui/icons";
import { PageLink } from "../components/ui/PageLink";
import { Picture } from "../components/ui/Picture";
import { copy, plural } from "../lib/copy";
import { SIZES } from "../lib/images";

// The collections index (design 1.10). Numbered collections from the catalog; the catalogue
// increment turns this into the staggered lookbook rows.

export default function CollectionsPage() {
  return (
    <>
      <HeaderBand kicker={copy.nav.collections} title={plural(catalog.collections.length, ...copy.collections.count)} sub={copy.pages.collectionsSub} />
      <section data-surface="light" className="surface-ivory">
        <ol className="wrap grid gap-s11 py-s11 md:grid-cols-2 md:gap-x-s6 lg:py-s13">
          {catalog.collections.map((c, i) => (
            <li key={c.slug} className="md:even:mt-s10">
              <PageLink to={`/${c.path}`} className="group block">
                <span className="relative block">
                  <Picture photo={c.cover} sizes={SIZES.collectionCard} className="arch block aspect-[4/5] w-full" />
                  <span aria-hidden="true" className="numeral-outline absolute -left-s2 -top-s6">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </span>
                <h2 className="t-title mt-s6 text-ink">{c.name}</h2>
                <p className="t-lead mt-s3 max-w-[38ch] text-ink-2">{c.story}</p>
                <p className="t-small mt-s4 text-ink-2">{collectionStats(c)}</p>
                <span className="link-light t-small mt-s4 inline-flex min-h-[44px] items-center gap-s2">
                  {copy.pages.seeCollection}
                  <IconArrowRight size={16} />
                </span>
              </PageLink>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
