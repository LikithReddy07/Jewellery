import { useState, type CSSProperties } from "react";
import type { PreviewParams } from "../state/preview-params";

// DEV-only pill (design 3.5). Inline styles only: Tailwind scans src/, so classes used only here
// would otherwise land in the production CSS. Reached only through a DEV-gated lazy import.
// This is the first cut: it lists ignored params and switches motion. The content warnings,
// route links, the `today` input and "Clear storage" arrive with the features they serve.

const SENTINEL = "__kanaka_dev_panel__";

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
  width: 280,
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

interface DevPanelProps {
  preview: PreviewParams | null;
}

export default function DevPanel({ preview }: DevPanelProps) {
  const [open, setOpen] = useState(false);

  if (preview && !preview.panel) return null;

  const invalid = preview?.invalid ?? [];
  const base = import.meta.env.BASE_URL;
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

  return (
    <div data-dev-panel={SENTINEL}>
      <button
        type="button"
        aria-expanded={open}
        style={{ ...pill, background: invalid.length ? "rgba(160,110,20,0.92)" : pill.background }}
        onClick={() => setOpen((o) => !o)}
      >
        DEV{invalid.length ? ` · ${invalid.length}` : ""}
      </button>
      {open && (
        <div style={panel}>
          {invalid.length > 0 && <div style={{ color: "#f99" }}>Ignored: {invalid.join(", ")}</div>}

          <p style={heading}>Motion</p>
          {toggle("motion", [null, "reduce", "full"], ["auto", "reduce", "full"])}

          <p style={heading}>Pages</p>
          <a href={base} style={link}>
            home
          </a>
          <a href={`${base}nope/`} style={link}>
            404
          </a>
        </div>
      )}
    </div>
  );
}
