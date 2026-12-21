import { useCallback, useState, type FormEvent, type ReactNode } from "react";
import { catalog, site } from "../../config/catalog";
import { copyText } from "../../lib/clipboard";
import { copy } from "../../lib/copy";
import { buildBookingMessage } from "../../lib/message";
import { openExternal } from "../../lib/open-external";
import { shareLinkNatively } from "../../lib/share";
import { shareLink, shareTitle } from "../../lib/share-link";
import { FINE, matchesNow } from "../../lib/useMediaQuery";
import { waUrl } from "../../lib/whatsapp";
import { useBag } from "../../state/bag-context";
import { useUi } from "../../state/ui-context";
import { CopyDialog, type CopyKind } from "./CopyDialog";
import { ShareMenu } from "./ShareMenu";
import type { BookingFormApi } from "./use-booking-form";

// Send booking request, Copy message and Share with family (design 6.5–6.8), for the drawer and
// the bag page. Each surface renders the returned dialogs once, under its own overlay names.
// - Send is the form's submit. Validation is synchronous, so the handler still holds the click's
//   user activation when openExternal() clicks the wa.me link (a new tab on fine pointers, the app
//   on touch). Nothing can tell whether WhatsApp opened, so every send also shows "Opening
//   WhatsApp…" with a Copy action, and the form keeps its values.
// - Copy message validates the same way, then tries the clipboard, the textarea fallback and
//   finally the copy dialog (6.7).
// - Share needs only a piece in the bag: the system share sheet, or the WhatsApp / Copy link menu.

interface ActionNames {
  copy: string;
  share: string;
}

export interface BookingActions {
  submit(e: FormEvent<HTMLFormElement>): void;
  copyMessage(): void;
  share(button: HTMLElement): void;
  dialogs: ReactNode;
}

export function useBookingActions(form: BookingFormApi, names: ActionNames): BookingActions {
  const bag = useBag();
  const { toast, openOverlay, closeOverlay } = useUi();
  const [copying, setCopying] = useState<{ text: string; kind: CopyKind }>({ text: "", kind: "message" });
  const [sharing, setSharing] = useState<{ link: string; anchor: DOMRect | null }>({ link: "", anchor: null });

  const copyFlow = useCallback(
    async (text: string, kind: CopyKind): Promise<boolean> => {
      if (await copyText(text)) {
        toast(kind === "message" ? copy.toasts.messageCopied : copy.toasts.linkCopied);
        return true;
      }
      setCopying({ text, kind });
      openOverlay({ name: names.copy, kind: "child" });
      return false;
    },
    [toast, openOverlay, names.copy],
  );

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const request = form.attempt();
    if (!request) return;
    // Built on demand and handed straight to the anchor (see the PII note in whatsapp.ts).
    const message = buildBookingMessage(request, catalog);
    openExternal(waUrl(site.contact.whatsapp, message), { newTab: matchesNow(FINE) });
    toast(copy.toasts.opening, { action: { label: copy.bag.copyShort, onClick: () => void copyFlow(message, "message") } });
  };

  const copyMessage = () => {
    const request = form.attempt();
    if (!request) return;
    void copyFlow(buildBookingMessage(request, catalog), "message");
  };

  const share = (button: HTMLElement) => {
    if (bag.count === 0) return;
    const link = shareLink(site.siteUrl, bag.state.items);
    const title = shareTitle(site.brand.name);
    void shareLinkNatively({ title, text: `${title}:`, url: link }).then((outcome) => {
      if (outcome !== "fallback") return;
      setSharing({ link, anchor: button.getBoundingClientRect() });
      openOverlay({ name: names.share, kind: "child" });
    });
  };

  const dialogs = (
    <>
      <CopyDialog name={names.copy} text={copying.text} kind={copying.kind} />
      <ShareMenu
        name={names.share}
        link={sharing.link}
        anchor={sharing.anchor}
        onCopyLink={() => {
          void copyFlow(sharing.link, "link").then((copied) => {
            if (copied) closeOverlay(names.share);
          });
        }}
      />
    </>
  );

  return { submit, copyMessage, share, dialogs };
}
