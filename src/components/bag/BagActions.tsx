import type { ReactNode } from "react";
import { copy, fill } from "../../lib/copy";
import { cx } from "../../lib/cx";
import { groupINR } from "../../lib/money";
import { useBag } from "../../state/bag-context";
import { Magnetic, MagneticLabel } from "../cursor/Magnetic";
import { buttonClass } from "../ui/button-styles";
import { IconCopy, IconShare, IconWhatsApp } from "../ui/icons";

// The bag's actions (design 1.10 Bag drawer, Bag page; review finding 3).
// - "footer" (the drawer's sticky footer and the laptop form panel): "Estimated rent ₹x · Deposit
//   ₹y", the full-width "Send booking request", and a row of two 44px pills with an icon and a
//   short label, "Copy" and "Share", whose accessible names are "Copy message" and "Share with
//   family". Two full secondary buttons would need about 396px, wider than a phone (finding 3).
// - "bar" (the bag page's action bar on phones and tablets, on the tab bar): Send in gold with the
//   WhatsApp glyph, "Send" on narrow phones, then the same two pills in their dark style.
// Send is a submit button of the booking form through `form`, wherever it sits in the DOM.

interface BagActionsProps {
  variant: "footer" | "bar";
  formId: string;
  onCopy(): void;
  onShare(button: HTMLElement): void;
  className?: string;
}

function Pill({ dark, label, short, icon, onClick }: { dark: boolean; label: string; short: string; icon: ReactNode; onClick(button: HTMLElement): void }) {
  return (
    <button type="button" aria-label={label} className={cx("bag-pill", dark ? "bag-pill-dark" : "bag-pill-light")} onClick={(e) => onClick(e.currentTarget)}>
      {icon}
      <span>{short}</span>
    </button>
  );
}

export function BagActions({ variant, formId, onCopy, onShare, className }: BagActionsProps) {
  const { estimate } = useBag();
  const pills = (dark: boolean) => (
    <>
      <Pill dark={dark} label={copy.bag.copy} short={copy.bag.copyShort} icon={<IconCopy size={18} />} onClick={onCopy} />
      <Pill dark={dark} label={copy.bag.share} short={copy.bag.shareShort} icon={<IconShare size={18} />} onClick={onShare} />
    </>
  );

  if (variant === "bar") {
    return (
      <div data-surface="dark" className={cx("action-bar bag-bar", className)}>
        <button type="submit" form={formId} aria-label={copy.bag.send} className={buttonClass({ className: "bag-bar-send" })}>
          <span className="btn-label">
            <IconWhatsApp size={20} />
            <span className="cta-short">{copy.bag.sendShort}</span>
            <span className="cta-full">{copy.bag.send}</span>
          </span>
        </button>
        {pills(true)}
      </div>
    );
  }

  return (
    <div data-surface="light" className={cx("bag-actions", className)}>
      <p className="bag-actions-totals">
        {fill(copy.bag.totals, { rent: groupINR(estimate.rentTotal), deposit: groupINR(estimate.deposit) })}
      </p>
      {/* Magnetic on laptops with a mouse (design 7.2 moment 8); the phone bar above isn't. */}
      <Magnetic className="magnetic-block">
        <button type="submit" form={formId} className={buttonClass({ surface: "light", block: true })}>
          <span className="btn-label">
            <MagneticLabel>
              <IconWhatsApp size={20} className="text-gold-3" />
              {copy.bag.send}
            </MagneticLabel>
          </span>
        </button>
      </Magnetic>
      <div className="bag-pill-row">{pills(false)}</div>
    </div>
  );
}
