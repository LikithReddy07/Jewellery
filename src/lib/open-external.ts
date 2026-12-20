// Opens an external URL from code, for the booking submit (design 6.6). With ExternalLink, this is
// the only place allowed to set a link target (lint, design 13.1).
//
// A real anchor click keeps the click's user activation, so the new tab isn't blocked, and
// `noopener noreferrer` plus the page's no-referrer policy send nothing about this site. It does
// not use window.open: with noopener, window.open returns null even when the tab opens, so a
// blocked popup can't be told apart from success.

export function openExternal(url: string, { newTab }: { newTab: boolean }): void {
  const root = document.getElementById("overlay-root") ?? document.body;
  const a = document.createElement("a");
  a.href = url;
  a.rel = "noopener noreferrer";
  if (newTab) a.target = "_blank";
  root.appendChild(a);
  try {
    a.click();
  } finally {
    a.remove();
  }
}
