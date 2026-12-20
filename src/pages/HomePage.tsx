import { catalog, collectionStats, site } from "../config/catalog";
import { PageTitle } from "../components/layout/PageTitle";
import { ArchRow } from "../components/motifs/ArchRow";
import { KasuCoin } from "../components/motifs/KasuCoin";
import { ButtonLink } from "../components/ui/Button";
import { FramedPhoto } from "../components/ui/FramedPhoto";
import { GoldText } from "../components/ui/GoldText";
import { IconArrowRight } from "../components/ui/icons";
import { PageLink } from "../components/ui/PageLink";
import { Picture } from "../components/ui/Picture";
import { copy } from "../lib/copy";
import { SIZES } from "../lib/images";

// Home (design 1.10 Home). A still version of the lamp hero and the collections, from the catalog,
// until the home increment adds the lamp, the occasion picker, the meter, the runway and the rest.

export default function HomePage() {
  const { home } = site;
  return (
    <>
      <section data-surface="dark" className="relative overflow-hidden">
        <div className="wrap grid items-center gap-s10 pb-s11 pt-s8 lg:min-h-[calc(100svh-var(--notice-h)-var(--header-h))] lg:grid-cols-12 lg:gap-s6 lg:py-s10">
          <div className="lg:col-span-6">
            <p className="t-label text-gold-ink">{home.eyebrow}</p>
            <PageTitle className="t-display-xl mt-s6">
              {home.headline.map((line) => (
                <GoldText key={line} sheen="mount" className="whitespace-nowrap">
                  {line}
                </GoldText>
              ))}
            </PageTitle>
            <p className="t-lead mt-s7 max-w-[34ch] text-cream-2 [text-wrap:balance]">{home.sub}</p>
            <div className="mt-s9 flex flex-wrap gap-s4">
              <ButtonLink to="/occasions/">{copy.hero.primary}</ButtonLink>
              <ButtonLink to="/collections/" variant="secondary">
                {copy.hero.secondary}
              </ButtonLink>
            </div>
          </div>
          <FramedPhoto
            photo={home.heroPhoto}
            sizes={SIZES.hero}
            priority
            className="mx-auto w-[min(72vw,380px)] lg:col-span-5 lg:col-start-8 lg:w-full lg:max-w-[340px]"
          />
        </div>
        <ul className="wrap grid grid-cols-2 gap-x-s6 gap-y-s5 border-t border-hairline pb-s12 pt-s8 lg:grid-cols-4">
          {home.promises.map((promise) => (
            <li key={promise} className="t-small flex items-start gap-s3 text-cream-2">
              <KasuCoin size={20} className="mt-px shrink-0" />
              {promise}
            </li>
          ))}
        </ul>
        <ArchRow surface="ivory" className="absolute inset-x-0 bottom-0" />
      </section>

      <section data-surface="light" aria-labelledby="home-collections" className="surface-ivory">
        <div className="wrap py-s11 lg:py-s13">
          <div className="flex items-end justify-between gap-s6">
            <h2 id="home-collections" className="t-title text-ink">
              {copy.nav.collections}
            </h2>
            <PageLink to="/collections/" className="link-light t-small inline-flex min-h-[44px] items-center gap-s2">
              {copy.shell.allCollections}
              <IconArrowRight size={16} />
            </PageLink>
          </div>
          <ul className="mt-s9 grid gap-s8 md:grid-cols-3 md:gap-s6">
            {catalog.collections.map((c) => (
              <li key={c.slug}>
                <PageLink to={`/${c.path}`} className="group block">
                  <Picture photo={c.cover} sizes={SIZES.collectionCard} className="arch block aspect-[4/5] w-full" />
                  <span className="t-heading mt-s5 block text-ink">{c.name}</span>
                  <span className="t-small mt-s2 block text-ink-2">{collectionStats(c)}</span>
                </PageLink>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
