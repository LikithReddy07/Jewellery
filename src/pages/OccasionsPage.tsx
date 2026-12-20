import { catalog } from "../config/catalog";
import { HeaderBand } from "../components/layout/HeaderBand";
import { IconArrowRight } from "../components/ui/icons";
import { PageLink } from "../components/ui/PageLink";
import { Picture } from "../components/ui/Picture";
import { copy, plural } from "../lib/copy";
import { SIZES } from "../lib/images";

// The occasions index (design 1.10, review finding 10). Every occasion from the catalog; the
// catalogue increment turns this into the themed function bands.

export default function OccasionsPage() {
  return (
    <>
      <HeaderBand surface="kumkum" kicker={copy.nav.occasions} title={copy.pages.occasionsTitle} sub={copy.occasions.sub} />
      <section data-surface="light" className="surface-ivory">
        <ul className="wrap grid gap-x-s6 gap-y-s10 py-s11 md:grid-cols-2 lg:grid-cols-3 lg:py-s13">
          {catalog.occasions.map((o) => (
            <li key={o.slug}>
              <PageLink to={`/${o.path}`} className="group flex gap-s5">
                <Picture photo={o.image} sizes={SIZES.thumb} className="arch block aspect-[4/5] w-[96px] shrink-0" />
                <span className="min-w-0 pt-s2">
                  <span className="t-heading block text-ink">{o.name}</span>
                  {o.localName && <span className="t-small mt-s1 block text-ink-2">{o.localName}</span>}
                  <span className="t-small mt-s3 flex items-center gap-s2 text-maroon-ink">
                    {plural(o.pieceCodes.length, ...copy.pieces.count)}
                    <IconArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-1" />
                  </span>
                </span>
              </PageLink>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
