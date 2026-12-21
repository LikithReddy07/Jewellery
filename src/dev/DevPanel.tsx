import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import issues from "virtual:catalog-issues";
import { catalog } from "../config/catalog";
import { removeKey, storageNotes } from "../lib/storage";
import type { PreviewParams } from "../state/preview-params";
import { useUi } from "../state/ui-context";

// DEV-only pill (design 3.5). Inline styles only: Tailwind scans src/, so classes used only here
// would otherwise land in the production CSS. Reached only through a DEV-gated lazy import.
// It lists the content warnings from the build plugin (placeholders, demo entries, the link-preview
// base, photo sizes, copy-versus-config checks), storage problems and ignored params, and has
// route links, the motion switch, a `today` input and "Clear storage". It renders in
// #overlay-root, so it stays usable while an overlay makes #root inert.

const SENTINEL = "__kanaka_dev_panel__";
const STORED = { local: ["jw.bag.v1", "jw.saved.v1"], session: ["jw.scroll.v1", "jw.reloaded"] } as const;

function hrefWith(changes: Record<string, string | null>): string {
  const q = new URLSearchParams(window.location.search);
  for (const [key, value] of Object.entries(changes)) {
    if (value === null) q.delete(key);
    else q.set(key, value);
  }
  const query = q.toString();
  return `${window.location.pathname}${query ? `?${query}` : ""}`;
}

const font = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
// Bottom left, above the phone tab bar. --tabbar-h is 0px on laptops.
const pill: CSSProperties = {
  position: "fixed",
  left: 12,
  bottom: "calc(var(--tabbar-h) + 12px)",
  zIndex: 9999,
  height: 36,
  padding: "0 14px",
  borderRadius: 18,
  border: "1px solid rgba(255,255,255,0.18)",
  background: "rgba(0,0,0,0.78)",
  color: "#fff",
  font: `600 12px/36px ${font}`,
  letterSpacing: "0.08em",
  cursor: "pointer",
};
const panel: CSSProperties = {
  position: "fixed",
  left: 12,
  bottom: "calc(var(--tabbar-h) + 56px)",
  zIndex: 9999,
  width: "min(360px, calc(100vw - 24px))",
  boxSizing: "border-box",
  maxHeight: "70vh",
  overflowY: "auto",
  padding: 12,
  borderRadius: 12,
  background: "rgba(14,14,14,0.96)",
  color: "#eee",
  font: `12px/1.45 ${font}`,
  boxShadow: "0 12px 40px rgba(0,0,0,0.5)",
};
const heading: CSSProperties = { margin: "12px 0 6px", font: `600 11px/1.3 ${font}`, letterSpacing: "0.08em", textTransform: "uppercase", color: "#aaa" };
const link: CSSProperties = { display: "inline-block", margin: "0 6px 4px 0", padding: "2px 8px", borderRadius: 10, background: "rgba(255,255,255,0.08)", color: "#fff", textDecoration: "none" };
const control: CSSProperties = { font: `12px ${font}`, padding: "2px 6px", borderRadius: 8, border: "1px solid rgba(255,255,255,0.25)", background: "#222", color: "#fff" };

interface DevPanelProps {
  preview: PreviewParams | null;
}

export default function DevPanel({ preview }: DevPanelProps) {
  const [open, setOpen] = useState(false);
  const root = document.getElementById("overlay-root");
  const { openBag } = useUi();

  // ?drawer=open (design 3.5): the bag drawer on load, with no history entry of its own.
  const drawerOpened = useRef(false);
  useEffect(() => {
    if (preview?.drawer !== "open" || drawerOpened.current) return;
    drawerOpened.current = true;
    openBag("items", { history: false });
  }, [preview, openBag]);

  if ((preview && !preview.panel) || !root) return null;

  const invalid = preview?.invalid ?? [];
  const storage = [...storageNotes];
  const notes = invalid.length + issues.length + storage.length;
  const base = import.meta.env.BASE_URL;
  const one = (label: string, path: string | undefined): Array<[string, string]> => (path === undefined ? [] : [[label, path]]);
  const routes: Array<[string, string]> = [
    ["home", ""],
    ["collections", "collections/"],
    ...catalog.collections.map((c): [string, string] => [c.name, c.path]),
    ["occasions", "occasions/"],
    ...one("an occasion", catalog.occasions[0]?.path),
    ["looks", "looks/"],
    ...one("a look", catalog.looks[0]?.path),
    ...one("a piece", catalog.pieces[0]?.path),
    ["bag", "bag/"],
    ["bag drawer", `${catalog.pieces[0]?.path ?? ""}?drawer=open`],
    ["shared bag", "bag/?items=KN-H012,KN-E004,KN-ZZ999"],
    ["saved", "saved/"],
    ["how it works", "how-it-works/"],
    ["faq", "faq/"],
    ...one("visit", catalog.site.studio.enabled ? "visit/" : undefined),
    ["404", "nope/"],
    // What npm run og-base captures (design 5.4).
    ["og template", "?og=template&panel=0"],
  ];
  const toggle = (key: string, values: Array<string | null>, labels: string[]) => {
    const current = new URLSearchParams(window.location.search).get(key);
    return (
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {values.map((v, i) => (
          <a key={labels[i]} href={hrefWith({ [key]: v })} style={{ ...link, outline: current === v ? "1px solid #fff" : "none" }}>
            {labels[i]}
          </a>
        ))}
      </div>
    );
  };
  const clearStorage = () => {
    for (const key of STORED.local) removeKey(key);
    for (const key of STORED.session) removeKey(key, "session");
    window.location.reload();
  };

  return createPortal(
    <div data-dev-panel={SENTINEL}>
      <button
        type="button"
        aria-expanded={open}
        style={{ ...pill, background: notes ? "rgba(160,110,20,0.92)" : pill.background }}
        onClick={() => setOpen((o) => !o)}
      >
        DEV{notes ? ` · ${notes}` : ""}
      </button>
      {open && (
        <div style={panel}>
          {invalid.length > 0 && <div style={{ color: "#f99" }}>Ignored: {invalid.join(", ")}</div>}
          {storage.length > 0 && <div style={{ color: "#f99" }}>Storage: {storage.join(", ")}</div>}

          {issues.length > 0 && (
            <>
              <p style={heading}>Content warnings · {issues.length}</p>
              <ul style={{ margin: 0, padding: "0 0 0 14px" }}>
                {issues.map((issue) => (
                  <li key={`${issue.file}|${issue.path}|${issue.message}`} style={{ marginBottom: 6 }}>
                    <span style={{ color: "#aaa" }}>
                      {issue.file}
                      {issue.path ? ` › ${issue.path}` : ""}
                    </span>
                    <br />
                    <span style={{ color: "#fc6" }}>{issue.message}</span>
                  </li>
                ))}
              </ul>
            </>
          )}

          <p style={heading}>Motion</p>
          {toggle("motion", [null, "reduce", "full"], ["auto", "reduce", "full"])}

          <p style={heading}>Today</p>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <input
              type="date"
              aria-label="Pretend today is"
              defaultValue={preview?.today ?? ""}
              style={control}
              onChange={(e) => window.location.assign(hrefWith({ today: e.target.value || null }))}
            />
            {preview?.today && (
              <a href={hrefWith({ today: null })} style={link}>
                real today
              </a>
            )}
          </div>

          <p style={heading}>Pages</p>
          {routes.map(([label, path]) => (
            <a key={`${label}|${path}`} href={`${base}${path}`} style={link}>
              {label}
            </a>
          ))}

          <p style={heading}>Storage</p>
          <button type="button" style={{ ...control, cursor: "pointer" }} onClick={clearStorage}>
            Clear storage and reload
          </button>
        </div>
      )}
    </div>,
    root,
  );
}
