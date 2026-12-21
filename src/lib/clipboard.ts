// Copying text (design 6.7), in order: the async Clipboard API, then a hidden read-only textarea
// with execCommand("copy"). When both fail, copyText() resolves false and the caller opens the copy
// dialog, which shows the text selected in a read-only field. Each failure moves to the next step,
// so the visitor always ends up with the text. Nothing is logged.

function copyWithTextarea(text: string): boolean {
  const field = document.createElement("textarea");
  field.value = text;
  field.readOnly = true;
  field.setAttribute("aria-hidden", "true");
  field.tabIndex = -1;
  // Off screen but rendered, so it can hold a selection. Styles set through CSSOM pass the CSP.
  field.style.position = "fixed";
  field.style.top = "0";
  field.style.left = "-9999px";
  field.style.opacity = "0";
  const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  (document.getElementById("overlay-root") ?? document.body).appendChild(field);
  try {
    field.select();
    field.setSelectionRange(0, text.length);
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    field.remove();
    previous?.focus({ preventScroll: true });
  }
}

/** True once the text is on the clipboard. */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Rejected (no permission, not focused, insecure context): try the textarea.
  }
  return copyWithTextarea(text);
}
