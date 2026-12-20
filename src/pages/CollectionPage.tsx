import { useParams } from "react-router";
import { catalog, collectionBySlug, collectionStats, pieceByCode } from "../config/catalog";
import { HeaderBand } from "../components/layout/HeaderBand";
import { PieceTile } from "../components/catalogue/PieceTile";
import { ButtonLink } from "../components/ui/Button";
import { EmptyState } from "../components/ui/EmptyState";
import { PageLink } from "../components/ui/PageLink";
import { copy } from "../lib/copy";
import { SIZES } from "../lib/images";
import NotFoundPage from "./NotFoundPage";

// One collection (design 1.10). Its pieces from the catalog; filters, sort and the story tile
// arrive with the catalogue increment.

export default function CollectionPage() {
  const { slug = "" } = useParams();
  const collection = collectionBySlug(slug);
  if (!collection) return <NotFoundPage />;
  const pieces = collection.pieceCodes.flatMap((code) => pieceByCode(code) ?? []);
  const others = catalog.collections.filter((c) => c.slug !== collection.slug);

  return (
    <>
      <HeaderBand
        kicker={copy.nav.collections}
        title={collection.name}
        sub={collection.story}
        photo={{ photo: collection.cover, sizes: SIZES.headerCover }}
      >
        <p className="t-small text-gold-ink">{collectionStats(collection)}</p>
      </HeaderBand>

      <section data-surface="light" className="surface-ivory">
        <div className="wrap py-s11 lg:py-s12">
          {pieces.length > 0 ? (
            <ul className="grid grid-cols-2 gap-x-s3 gap-y-s9 md:grid-cols-3 lg:gap-x-s6">
              {pieces.map((p) => (
                <li key={p.code}>
                  <PieceTile piece={p} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title={copy.collection.empty}
              actions={
                <ButtonLink to="/collections/" surface="light">
                  {copy.actions.seeCollections}
                </ButtonLink>
              }
            />
          )}

          {others.length > 0 && (
            <nav aria-labelledby="other-collections" className="mt-s12 border-t border-ink/15 pt-s8">
              <h2 id="other-collections" className="t-heading text-ink">
                {copy.pages.otherCollections}
              </h2>
              <ul className="mt-s4 flex flex-wrap gap-x-s6">
                {others.map((c) => (
                  <li key={c.slug}>
                    <PageLink to={`/${c.path}`} className="link-light t-body inline-flex min-h-[44px] items-center">
                      {c.name}
                    </PageLink>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
      </section>
    </>
  );
}
