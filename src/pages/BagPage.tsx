import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { catalog, occasionBySlug } from "../config/catalog";
import { BagActions } from "../components/bag/BagActions";
import { BagItems, BagLookLine } from "../components/bag/BagItems";
import { EMPTY_BOOKING_VALUES } from "../components/bag/booking-values";
import { BookingForm } from "../components/bag/BookingForm";
import { Estimate } from "../components/bag/Estimate";
import { SharedPicks } from "../components/bag/SharedPicks";
import { useBookingActions } from "../components/bag/use-booking-actions";
import { useBookingForm } from "../components/bag/use-booking-form";
import { BottomBarSlot } from "../components/layout/BottomBarSlot";
import { PageTitle } from "../components/layout/PageTitle";
import { Kolam } from "../components/motifs/Kolam";
import { Mango } from "../components/motifs/Mango";
import { ButtonLink } from "../components/ui/Button";
import { EmptyState } from "../components/ui/EmptyState";
import { copy } from "../lib/copy";
import { formatLong } from "../lib/dates";
import { parseItemsParam } from "../lib/share-link";
import { LAPTOP, useMediaQuery } from "../lib/useMediaQuery";
import { useBag } from "../state/bag-context";

// The bag page (design 1.10 Bag page). An ivory counter: the count and "Your bag", then the
// shared-picks panel when the URL has ?items=, then the bag itself.
// - Laptop: the items, the hint and the estimate in 7 columns; the booking form in a sandal panel
//   in the last 5, sticky under the header and never taller than the screen, scrolling inside
//   itself with the actions in a footer that sticks to its bottom, so Send stays in view however
//   long the list is (review finding 30).
// - Phone and tablet: stacked, with Send, Copy and Share in the page action bar on the tab bar.
// The Bag buttons don't open the drawer here; they bring this page back to its top (design 6.9).

const PREFIX = "page";

export default function BagPage() {
  const bag = useBag();
  const location = useLocation();
  const navigate = useNavigate();
  const laptop = useMediaQuery(LAPTOP);
  const [values, setValues] = useState(EMPTY_BOOKING_VALUES);
  const form = useBookingForm(PREFIX, values, setValues);
  const actions = useBookingActions(form, { copy: "page-copy", share: "page-share" });
  const raw = useMemo(() => new URLSearchParams(location.search).get("items"), [location.search]);
  const shared = useMemo(() => parseItemsParam(raw, catalog), [raw]);
  const empty = bag.count === 0;

  // Add all or Hide: the URL loses ?items= (a replace), so a reload doesn't bring the panel back.
  // Focus goes to the bag's own list, or the page title while the bag is empty.
  const doneWithShared = () => {
    const rest = new URLSearchParams(location.search);
    rest.delete("items");
    const search = rest.toString();
    navigate({ pathname: location.pathname, search: search ? `?${search}` : "", hash: location.hash }, { replace: true });
    requestAnimationFrame(() => {
      const target = document.getElementById(form.id("items")) ?? document.querySelector<HTMLElement>("#main h1");
      target?.focus({ preventScroll: true });
    });
  };

  // Over the title, like the line on an invitation: the function and its date, once chosen.
  const { occasion, functionDate } = bag.state;
  const occasionName = occasion ? occasionBySlug(occasion)?.name : undefined;
  const kicker = [occasionName, functionDate ? formatLong(functionDate) : undefined].filter(Boolean).join(" · ");
  const title = (
    <div className="bag-page-title">
      {kicker && <p className="t-label mb-s3 text-maroon-ink">{kicker}</p>}
      <PageTitle className="t-display text-ink">{copy.bag.title}</PageTitle>
    </div>
  );

  return (
    <>
      {/* No overflow on the section: it would become the sticky panel's scroll container and the
          panel would never stick (finding 30). The ornament is clipped in its own layer instead. */}
      <section data-surface="light" className="surface-ivory relative">
        {/* Shared picks bring their own kolam; one ornament per corner (design 1.1 rule 2). */}
        {!shared && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <Kolam size={260} tone="ink" className="absolute -right-16 -top-10 opacity-[0.07] lg:right-[5%] lg:top-s8" />
          </div>
        )}
        {empty ? (
          <div className="wrap relative pb-s12 pt-s10 lg:pb-s13 lg:pt-s12">
            {title}
            {shared && <SharedPicks items={shared} onDone={doneWithShared} className="mt-s8 lg:mt-s9" />}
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
          </div>
        ) : (
          // On laptops, without shared picks, the title heads the left column, so the form panel
          // starts 24px under the header and Send is in view from the first screen.
          <div className="wrap relative pb-s12 pt-s10 lg:pb-s13 lg:pt-s6">
            <div className="bag-page-grid" data-shared={shared ? "" : undefined}>
              {title}
              {shared && <SharedPicks items={shared} onDone={doneWithShared} className="bag-page-shared" />}
              <div className="bag-page-main">
                <BagItems level="h2" headingId={form.id("items")} registerHeading={form.register("items")} error={form.visible("items")} />
                <BagLookLine className="mt-s5" />
                <Estimate className="mt-s7" />
              </div>
              <section aria-labelledby={`${PREFIX}-booking-title`} className="bag-panel">
                <div className="bag-panel-body">
                  <h2 id={`${PREFIX}-booking-title`} className="t-label text-ink-2">
                    {copy.bag.form.title}
                  </h2>
                  <BookingForm form={form} onSubmit={actions.submit} className="mt-s2" />
                  <p className="bag-privacy mt-s6">
                    <Mango size={18} tone="ink" className="mt-px shrink-0" />
                    <span>{copy.bag.privacy}</span>
                  </p>
                </div>
                {laptop && (
                  <div className="bag-panel-footer">
                    <BagActions variant="footer" formId={form.formId} onCopy={actions.copyMessage} onShare={actions.share} />
                  </div>
                )}
              </section>
            </div>
          </div>
        )}
      </section>

      {!empty && !laptop && (
        <BottomBarSlot>
          <BagActions variant="bar" formId={form.formId} onCopy={actions.copyMessage} onShare={actions.share} />
        </BottomBarSlot>
      )}
      {actions.dialogs}
    </>
  );
}
