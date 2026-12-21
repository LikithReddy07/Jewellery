import { useMemo } from "react";
import { useParams } from "react-router";
import { catalog, collectionBySlug, collectionStats, pieceByCode, site } from "../config/catalog";
import { CollectionCard } from "../components/catalogue/CollectionCard";
import { PieceBrowser } from "../components/catalogue/PieceBrowser";
import { CoverHeader } from "../components/layout/CoverHeader";
import { ButtonLink } from "../components/ui/Button";
import { EmptyState } from "../components/ui/EmptyState";
import { copy, fill } from "../lib/copy";
import NotFoundPage from "./NotFoundPage";

// One collection (design 1.10 Collection): the noir header band with the cover, the sticky filter
// bar and the grid with its story tile (PieceBrowser), then "Other collections" as a snap row.

export default function CollectionPage() {
  const { slug = "" } = useParams();
  const collection = collectionBySlug(slug);
  const pieces = useMemo(() => (collection ? collection.pieceCodes.flatMap((code) => pieceByCode(code) ?? []) : []), [collection]);
  if (!collection) return <NotFoundPage />;
  const others = catalog.collections.filter((c) => c.slug !== collection.slug);
  const rental = fill(copy.collection.rental, { n: site.booking.rentalDays });

  return (
    <>
      <CoverHeader
        accent={collection.accent}
        crumbs={[{ label: copy.nav.home, to: "/" }, { label: copy.nav.collections, to: "/collections/" }, { label: collection.name }]}
        title={collection.name}
        lead={collection.story}
        meta={`${collectionStats(collection)} · ${rental}`}
        photo={collection.cover}
      />

      <section data-surface="light" className="surface-ivory relative">
        {pieces.length > 0 ? (
          <PieceBrowser pieces={pieces} story={collection.story} />
        ) : (
          <div className="wrap py-s12 lg:py-s13">
            <EmptyState
              title={copy.collection.empty}
              actions={
                <ButtonLink to="/collections/" surface="light">
                  {copy.actions.seeCollections}
                </ButtonLink>
              }
            />
          </div>
        )}
      </section>

      {others.length > 0 && (
        <section data-surface="light" aria-labelledby="other-collections" className="surface-ivory border-t border-ink/10">
          <div className="wrap pt-s11 lg:pt-s12">
            <h2 id="other-collections" className="t-title text-ink">
              {copy.pages.otherCollections}
            </h2>
          </div>
          <div role="region" aria-labelledby="other-collections" tabIndex={0} className="snap-row mt-s7 pb-s12 lg:mt-s8 lg:pb-s13">
            <ul className="snap-row-track">
              {others.map((c) => (
                <li key={c.slug} className="snap-row-item w-[160px] lg:w-[200px]">
                  <CollectionCard collection={c} variant="compact" />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
