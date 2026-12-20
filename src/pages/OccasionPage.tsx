import { useParams } from "react-router";
import { lookBySlug, occasionBySlug, pieceByCode } from "../config/catalog";
import { HeaderBand } from "../components/layout/HeaderBand";
import { PieceTile } from "../components/catalogue/PieceTile";
import { ButtonLink } from "../components/ui/Button";
import { EmptyState } from "../components/ui/EmptyState";
import { PageLink } from "../components/ui/PageLink";
import { copy, fill, plural } from "../lib/copy";
import { SIZES } from "../lib/images";
import NotFoundPage from "./NotFoundPage";

// One occasion (design 1.10). Its looks and matched pieces from the catalog; the themed header and
// the filter bar arrive with the catalogue increment.

export default function OccasionPage() {
  const { slug = "" } = useParams();
  const occasion = occasionBySlug(slug);
  if (!occasion) return <NotFoundPage />;
  const pieces = occasion.pieceCodes.flatMap((code) => pieceByCode(code) ?? []);
  const looks = occasion.lookSlugs.flatMap((s) => lookBySlug(s) ?? []);

  return (
    <>
      <HeaderBand
        surface="kumkum"
        kicker={occasion.localName}
        title={occasion.name}
        sub={occasion.blurb}
        photo={{ photo: occasion.image, sizes: SIZES.headerCover }}
      >
        <p className="t-small text-gold-ink">{plural(pieces.length, ...copy.pieces.count)}</p>
      </HeaderBand>

      <section data-surface="light" className="surface-ivory">
        <div className="wrap py-s11 lg:py-s12">
          {looks.length > 0 && (
            <div className="mb-s12">
              <h2 className="t-title text-ink">{fill(copy.pages.looksFor, { occasion: occasion.name })}</h2>
              <ul className="mt-s6 flex flex-wrap gap-x-s6">
                {looks.map((l) => (
                  <li key={l.slug}>
                    <PageLink to={`/${l.path}`} className="link-light t-lead inline-flex min-h-[44px] items-center">
                      {l.name}
                    </PageLink>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <h2 className="t-title text-ink">{fill(copy.pages.piecesFor, { occasion: occasion.name })}</h2>
          {pieces.length > 0 ? (
            <ul className="mt-s8 grid grid-cols-2 gap-x-s3 gap-y-s9 md:grid-cols-3 lg:gap-x-s6">
              {pieces.map((p) => (
                <li key={p.code}>
                  <PieceTile piece={p} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              className="mt-s9"
              title={copy.collection.empty}
              actions={
                <ButtonLink to="/collections/" surface="light">
                  {copy.actions.seeCollections}
                </ButtonLink>
              }
            />
          )}
        </div>
      </section>
    </>
  );
}
