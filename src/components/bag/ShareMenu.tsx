import { useId } from "react";
import { site } from "../../config/catalog";
import { copy } from "../../lib/copy";
import { shareText } from "../../lib/share-link";
import { FINE, LAPTOP, matchesNow, useMediaQuery } from "../../lib/useMediaQuery";
import { waShareUrl } from "../../lib/whatsapp";
import { useUi } from "../../state/ui-context";
import { Dialog } from "../ui/Dialog";
import { ExternalLink } from "../ui/ExternalLink";
import { IconButton } from "../ui/IconButton";
import { IconClose, IconLink, IconWhatsApp } from "../ui/icons";
import { Sheet } from "../ui/Sheet";

// The Share with family fallback (design 6.8), for browsers with no share sheet or a share that
// failed: "Send on WhatsApp" (wa.me with no number, so WhatsApp asks which chat) and "Copy link".
// A child overlay: a small popover over the Share button on laptops, a bottom sheet on phones and
// tablets. The link carries piece codes only.

interface ShareMenuProps {
  name: string;
  link: string;
  /** The Share button, measured when the menu opened (the laptop popover sits on it). */
  anchor: DOMRect | null;
  onCopyLink(): void;
}

export function ShareMenu({ name, link, anchor, onCopyLink }: ShareMenuProps) {
  const { closeOverlay } = useUi();
  const laptop = useMediaQuery(LAPTOP);
  const titleId = `share-title-${useId().replace(/:/g, "")}`;

  const options = (
    <ul className="share-options">
      <li>
        <ExternalLink
          href={waShareUrl(shareText(site.brand.name, link))}
          className="share-option"
          onClick={() => {
            // A laptop opens WhatsApp Web in a new tab, so the menu can close behind it. On touch the
            // link leaves for the app in this tab; going back in history now could cancel that.
            if (matchesNow(FINE)) closeOverlay(name);
          }}
        >
          <IconWhatsApp size={22} className="shrink-0 text-gold-1" />
          <span>{copy.shareMenu.whatsapp}</span>
        </ExternalLink>
      </li>
      <li>
        <button type="button" className="share-option" onClick={onCopyLink}>
          <IconLink size={22} className="shrink-0 text-gold-1" />
          <span>{copy.shareMenu.copyLink}</span>
        </button>
      </li>
    </ul>
  );

  if (laptop) {
    return (
      <Dialog name={name} kind="child" variant="popover" anchor={anchor} labelledBy={titleId}>
        <div data-surface="light" className="share-popover">
          <h2 id={titleId} className="t-label px-s3 pb-s2 pt-s1 text-ink-2">
            {copy.shareMenu.title}
          </h2>
          {options}
        </div>
      </Dialog>
    );
  }
  return (
    <Sheet name={name} kind="child" side="bottom" surface="ivory" labelledBy={titleId} className="share-sheet">
      <div data-surface="light" className="share-sheet-body">
        <span aria-hidden="true" className="sheet-handle" />
        <div className="share-sheet-head">
          <h2 id={titleId} className="t-heading text-ink">
            {copy.shareMenu.title}
          </h2>
          <IconButton tone="light" label={copy.shareMenu.close} className="-mr-s2" onClick={() => closeOverlay(name)}>
            <IconClose size={24} />
          </IconButton>
        </div>
        {options}
      </div>
    </Sheet>
  );
}
