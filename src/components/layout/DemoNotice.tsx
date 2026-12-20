import { useEffect } from "react";
import { site } from "../../config/catalog";
import { copy } from "../../lib/copy";
import { KasuCoin } from "../motifs/KasuCoin";

/**
 * The demo strip above the header (design 1.10 Shell), while site.showDemoNotice is true. Always
 * exactly --notice-h (32px): one line of label text with an ellipsis, the short form below 768px.
 * It scrolls away with the page. With the notice off, the pages step already wrote
 * data-demo-notice="off" into <html>; this sets it too, for the dev server.
 */
export function DemoNotice() {
  useEffect(() => {
    if (!site.showDemoNotice) document.documentElement.setAttribute("data-demo-notice", "off");
  }, []);
  if (!site.showDemoNotice) return null;
  return (
    <div data-surface="dark" className="surface-kumkum relative h-[var(--notice-h)] overflow-hidden border-b border-hairline">
      <div className="wrap flex h-full items-center justify-center gap-s2">
        <KasuCoin size={14} className="shrink-0" />
        <p className="t-label min-w-0 truncate text-cream-2">
          <span className="md:hidden">{copy.demoNoticeShort}</span>
          <span className="hidden md:inline">{copy.demoNotice}</span>
        </p>
      </div>
    </div>
  );
}
