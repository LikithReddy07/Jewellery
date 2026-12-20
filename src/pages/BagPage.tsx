import { site } from "../config/catalog";
import { PageTitle } from "../components/layout/PageTitle";
import { ButtonLink } from "../components/ui/Button";
import { EmptyState } from "../components/ui/EmptyState";
import { IconClose } from "../components/ui/icons";
import { IconButton } from "../components/ui/IconButton";
import { PageLink } from "../components/ui/PageLink";
import { Picture } from "../components/ui/Picture";
import { Price } from "../components/ui/Price";
import { copy, fill, plural } from "../lib/copy";
import { SIZES } from "../lib/images";
import { useBag } from "../state/bag-context";

// The bag page (design 1.10 Bag page). The bag store's pieces, kept across visits; the estimate,
// the booking form, the WhatsApp message and shared picks arrive with the bag increment.

export default function BagPage() {
  const bag = useBag();
  const days = site.booking.rentalDays;
  return (
    <section data-surface="light" className="surface-ivory">
      <div className="wrap pb-s12 pt-s10 lg:pb-s13 lg:pt-s12">
        <p className="t-label text-maroon-ink" aria-live="polite">
          {plural(bag.count, ...copy.bag.count)}
        </p>
        <PageTitle className="t-title mt-s3 text-ink">{copy.bag.title}</PageTitle>

        {bag.pieces.length === 0 ? (
          <EmptyState
            className="mt-s11"
            title={copy.bag.empty.title}
            body={copy.bag.empty.body}
            actions={
              <>
                <ButtonLink to="/occasions/" surface="light">
                  {copy.actions.shopByOccasion}
                </ButtonLink>
                <ButtonLink to="/collections/" variant="secondary" surface="light">
                  {copy.actions.seeCollections}
                </ButtonLink>
              </>
            }
          />
        ) : (
          <ul className="mt-s8 max-w-[720px] divide-y divide-ink/15 border-y border-ink/15">
            {bag.pieces.map((p) => (
              <li key={p.code} className="flex items-center gap-s4 py-s4">
                <Picture photo={p.photos[0]} sizes={SIZES.thumb} alt="" className="arch block aspect-[4/5] w-[64px] shrink-0" />
                <div className="min-w-0 flex-1">
                  <PageLink to={`/${p.path}`} className="t-card block text-ink hover:underline">
                    {p.name}
                  </PageLink>
                  <p className="t-label mt-s1 text-ink-2">{p.code}</p>
                  <p className="t-small mt-s1 text-ink">
                    <Price amount={p.rent} /> <span className="text-ink-2">{plural(days, ...copy.piece.perDays)}</span>
                  </p>
                </div>
                <IconButton tone="light" label={fill(copy.bag.remove, { name: p.name })} onClick={() => bag.remove(p.code)}>
                  <IconClose size={20} />
                </IconButton>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
