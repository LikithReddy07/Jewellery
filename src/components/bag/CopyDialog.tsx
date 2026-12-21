import { useId, useLayoutEffect, useRef } from "react";
import { site } from "../../config/catalog";
import { copy, fill } from "../../lib/copy";
import { useUi } from "../../state/ui-context";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";

// The copy dialog (design 6.7), the last of the three copy attempts: the text in a read-only field,
// all of it selected, with Select all and Close. A child overlay, so over the drawer it alone is
// live: Esc and Back close only it, and focus returns to the button that opened it.

export type CopyKind = "message" | "link";

interface CopyDialogProps {
  name: string;
  text: string;
  kind: CopyKind;
}

export function CopyDialog({ name, text, kind }: CopyDialogProps) {
  const { isOpen, closeOverlay } = useUi();
  const open = isOpen(name);
  const field = useRef<HTMLTextAreaElement>(null);
  const titleId = `copy-title-${useId().replace(/:/g, "")}`;
  const number = site.contact.phoneDisplay ?? `+${site.contact.whatsapp}`;
  const selectAll = () => {
    const el = field.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    el.select();
  };

  // Everything selected on open, so one press of the system's copy does it.
  useLayoutEffect(() => {
    const el = field.current;
    if (!open || !el) return;
    el.focus({ preventScroll: true });
    el.select();
  }, [open, text]);

  return (
    <Dialog name={name} kind="child" labelledBy={titleId} initialFocus={field}>
      <div data-surface="light" className="copy-dialog">
        <h2 id={titleId} className="t-heading text-ink">
          {kind === "message" ? copy.copyDialog.title : copy.copyDialog.linkTitle}
        </h2>
        <p className="t-small mt-s3 text-ink-2">{kind === "message" ? fill(copy.copyDialog.body, { number }) : copy.copyDialog.linkBody}</p>
        <textarea
          ref={field}
          readOnly
          aria-label={kind === "message" ? copy.copyDialog.field : copy.copyDialog.linkField}
          rows={kind === "message" ? 9 : 3}
          value={text}
          className="field-input field-textarea copy-dialog-text mt-s5"
        />
        <div className="mt-s5 flex flex-wrap gap-s3">
          <Button surface="light" onClick={selectAll}>
            {copy.copyDialog.selectAll}
          </Button>
          <Button surface="light" variant="secondary" onClick={() => closeOverlay(name)}>
            {copy.copyDialog.close}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
