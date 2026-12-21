import { useLayoutEffect, useRef, type Dispatch, type SetStateAction } from "react";
import { createPortal } from "react-dom";
import { copy } from "../../lib/copy";
import type { BookingField } from "../../lib/booking-validation";
import { useBag } from "../../state/bag-context";
import { useUi } from "../../state/ui-context";
import { Mango } from "../motifs/Mango";
import { ButtonLink } from "../ui/Button";
import { EmptyState } from "../ui/EmptyState";
import { IconArrowRight } from "../ui/icons";
import { PageLink } from "../ui/PageLink";
import { BagActions } from "./BagActions";
import { BagItems, BagLookLine } from "./BagItems";
import type { BookingValues } from "./booking-values";
import { BookingForm } from "./BookingForm";
import { Estimate } from "./Estimate";
import { useBookingActions } from "./use-booking-actions";
import { functionBlockId, useBookingForm } from "./use-booking-form";

// The drawer's body (design 1.10 Bag drawer), its own chunk. One scroll area, in order: the items,
// the complete-the-look hint or set line, the estimate, the form in four numbered blocks, the
// privacy line and "Open the bag page". The actions render into the drawer's sticky footer, above
// which the drawer's toasts float. Empty: an arch holding a kasu coin and two ways back in.
// It mounts each time the drawer opens, and opens where it was asked to (6.9): at the items, or
// scrolled to "01 Your function" with focus on the first empty required field.

const PREFIX = "drawer";

interface BagDrawerBodyProps {
  footer: HTMLElement | null;
  values: BookingValues;
  setValues: Dispatch<SetStateAction<BookingValues>>;
}

export default function BagDrawerBody({ footer, values, setValues }: BagDrawerBodyProps) {
  const bag = useBag();
  const { bagFocus } = useUi();
  const form = useBookingForm(PREFIX, values, setValues);
  const actions = useBookingActions(form, { copy: "bag-copy", share: "bag-share" });
  const scroller = useRef<HTMLDivElement>(null);
  const handled = useRef(-1);
  const empty = bag.count === 0;

  useLayoutEffect(() => {
    if (handled.current === bagFocus.seq) return;
    handled.current = bagFocus.seq;
    const el = scroller.current;
    if (!el) return;
    if (bagFocus.focus !== "form" || empty) {
      el.scrollTop = 0;
      return;
    }
    const block = document.getElementById(functionBlockId(PREFIX));
    if (block) el.scrollTop = Math.max(0, block.offsetTop - 16);
    const { state } = bag;
    const missing: BookingField | null =
      state.occasion === null
        ? "occasion"
        : state.functionDate === null
          ? "functionDate"
          : state.collectDate === null
            ? "collectDate"
            : state.returnDate === null
              ? "returnDate"
              : form.handover === null
                ? "handover"
                : form.handover === "delivery" && values.area.trim() === ""
                  ? "area"
                  : values.name.trim() === ""
                    ? "name"
                    : null;
    const target = (missing && document.getElementById(form.id(missing))) || block;
    target?.focus({ preventScroll: true });
  }, [bagFocus, empty, bag, form, values]);

  if (empty) {
    return (
      <div ref={scroller} className="bag-drawer-scroll">
        <div className="bag-drawer-col">
          <EmptyState
            as="h3"
            className="py-s10"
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
        {actions.dialogs}
      </div>
    );
  }

  return (
    <>
      <div ref={scroller} className="bag-drawer-scroll">
        <div className="bag-drawer-col">
          <BagItems headingId={form.id("items")} registerHeading={form.register("items")} error={form.visible("items")} />
          <BagLookLine className="mt-s5" />
          <Estimate className="mt-s6" />
          <div className="booking-panel mt-s6">
            <BookingForm form={form} onSubmit={actions.submit} />
          </div>
          <p className="bag-privacy mt-s6">
            <Mango size={18} tone="ink" className="mt-px shrink-0" />
            <span>{copy.bag.privacy}</span>
          </p>
          <PageLink to="/bag/" className="bag-open-page">
            {copy.bag.openPage}
            <IconArrowRight size={18} />
          </PageLink>
        </div>
      </div>
      {footer &&
        createPortal(
          <div className="bag-drawer-col">
            <BagActions variant="footer" formId={form.formId} onCopy={actions.copyMessage} onShare={actions.share} />
          </div>,
          footer,
        )}
      {actions.dialogs}
    </>
  );
}
