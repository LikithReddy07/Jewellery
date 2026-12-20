import { copy } from "../../lib/copy";

/**
 * "Skip to content", the first focusable element on every page (design 10.2). Visible on focus.
 * It focuses <main> directly instead of following #main, so the URL never picks up a hash.
 */
export function SkipLink() {
  return (
    <a
      href="#main"
      className="skip-link t-button"
      onClick={(e) => {
        const main = document.getElementById("main");
        if (!main) return;
        e.preventDefault();
        main.focus();
      }}
    >
      {copy.shell.skip}
    </a>
  );
}
