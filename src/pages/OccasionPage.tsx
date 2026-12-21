import { useMemo } from "react";
import { useParams } from "react-router";
import { lookBySlug, occasionBySlug, pieceByCode } from "../config/catalog";
import { LooksPattern } from "../components/catalogue/LookCard";
import { PieceBrowser } from "../components/catalogue/PieceBrowser";
import { CoverHeader } from "../components/layout/CoverHeader";
import { ButtonLink } from "../components/ui/Button";
import { EmptyState } from "../components/ui/EmptyState";
import type { Facet } from "../lib/filters";
import { copy, fill, plural } from "../lib/copy";
import NotFoundPage from "./NotFoundPage";

// One occasion (design 1.10 Occasion): the header in the occasion's theme with its accent Kolam,
// then "Looks for {occasion}" in the looks pattern (left out when it has no looks), then "Pieces
// for {occasion}" with the same filter bar and grid as a collection, without the Occasion facet.
// Adding a piece here fills the bag's occasion while it is still empty.

const NO_OCCASION_FACET: readonly Facet[] = ["occasion"];

export default function OccasionPage() {
  const { slug = "" } = useParams();
  const occasion = occasionBySlug(slug);
  const pieces = useMemo(() => (occasion ? occasion.pieceCodes.flatMap((code) => pieceByCode(code) ?? []) : []), [occasion]);
  if (!occasion) return <NotFoundPage />;
  const looks = occasion.lookSlugs.flatMap((s) => lookBySlug(s) ?? []);

  return (
    <>
      <CoverHeader
        theme={occasion.theme}
        crumbs={[{ label: copy.nav.home, to: "/" }, { label: copy.nav.occasions, to: "/occasions/" }, { label: occasion.name }]}
        title={occasion.name}
        subtitle={occasion.localName}
        lead={occasion.blurb}
        meta={plural(pieces.length, ...copy.pieces.count)}
        photo={occasion.image}
      />

      {looks.length > 0 && (
        <section data-surface="light" aria-labelledby="occasion-looks" className="surface-ivory">
          <div className="wrap pt-s11 lg:pt-s13">
            <h2 id="occasion-looks" className="t-title text-ink">
              {fill(copy.pages.looksFor, { occasion: occasion.name })}
            </h2>
            <LooksPattern looks={looks} className="mt-s8 lg:mt-s9" />
          </div>
        </section>
      )}

      <section data-surface="light" aria-labelledby="occasion-pieces" className="surface-ivory relative">
        <div className="wrap pt-s11 lg:pt-s12">
          <h2 id="occasion-pieces" className="t-title text-ink">
            {fill(copy.pages.piecesFor, { occasion: occasion.name })}
          </h2>
        </div>
        {pieces.length > 0 ? (
          <PieceBrowser pieces={pieces} exclude={NO_OCCASION_FACET} occasion={occasion.slug} />
        ) : (
          <div className="wrap pb-s12 pt-s9 lg:pb-s13">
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
    </>
  );
}
