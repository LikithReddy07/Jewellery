import { useParams } from "react-router";
import { catalog, lookBySlug, occasionBySlug, pieceByCode } from "../config/catalog";
import { HeaderBand } from "../components/layout/HeaderBand";
import { PieceTile } from "../components/catalogue/PieceTile";
import { ChipLink } from "../components/ui/Chip";
import { lookOffer, offerHeadline } from "../lib/looks";
import { SIZES } from "../lib/images";
import NotFoundPage from "./NotFoundPage";

// One look (design 1.10). Its occasion, offer and pieces from the catalog; the price block and the
// add buttons arrive with the catalogue and bag increments.

export default function LookPage() {
  const { slug = "" } = useParams();
  const look = lookBySlug(slug);
  if (!look) return <NotFoundPage />;
  const occasion = occasionBySlug(look.occasion);
  const pieces = look.pieces.flatMap((code) => pieceByCode(code) ?? []);

  return (
    <>
      <HeaderBand title={look.name} sub={look.story} photo={{ photo: look.cover, sizes: SIZES.headerCover }}>
        <div className="flex flex-wrap items-center gap-s4">
          {occasion && (
            <ChipLink tone="dark" to={`/${occasion.path}`}>
              {occasion.name}
            </ChipLink>
          )}
          <p className="t-price text-ivory">{offerHeadline(look, lookOffer(look, catalog))}</p>
        </div>
      </HeaderBand>
      <section data-surface="light" className="surface-ivory">
        <ul className="wrap grid grid-cols-2 gap-x-s3 gap-y-s9 py-s11 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-s6 lg:py-s12">
          {pieces.map((p) => (
            <li key={p.code}>
              <PieceTile piece={p} />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
