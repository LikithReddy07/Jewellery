import type { PreviewParams } from "../state/preview-params";

// DEV-only preview controls (design 3.5). Reached only through
// `import.meta.env.DEV ? import("./dev/preview") : …` in main.tsx. Every value is allowlisted;
// anything else is ignored and listed in the DEV pill.

const SENTINEL = "__kanaka_dev_preview__";
const DEV_KEYS = new Set(["motion", "panel", "og", "today", "drawer", "lamp"]);
/** Params the app itself reads (design 2.3). They belong to the pages, so they are not listed here. */
const APP_KEYS = new Set(["items", "type", "style", "stone", "price", "occasion", "sort"]);
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** True for a YYYY-MM-DD string that names a real calendar day (so not 2027-02-30). */
function isRealDate(value: string): boolean {
  if (!DATE.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

export function readPreview(search: string): PreviewParams {
  const q = new URLSearchParams(search);
  const invalid: string[] = [];
  const reject = (key: string, value: string) => invalid.push(`${key}=${value}`);
  for (const key of q.keys()) if (!DEV_KEYS.has(key) && !APP_KEYS.has(key)) invalid.push(`${key} (unknown)`);

  const params: PreviewParams = {
    motion: null,
    panel: true,
    og: null,
    today: null,
    drawer: null,
    lamp: null,
    invalid,
  };

  const motion = q.get("motion");
  if (motion !== null) {
    if (motion === "reduce" || motion === "full") params.motion = motion;
    else reject("motion", motion);
  }
  const panel = q.get("panel");
  if (panel !== null) {
    if (panel === "0" || panel === "1") params.panel = panel === "1";
    else reject("panel", panel);
  }
  const og = q.get("og");
  if (og !== null) {
    if (og === "template") params.og = og;
    else reject("og", og);
  }
  const today = q.get("today");
  if (today !== null) {
    if (isRealDate(today)) params.today = today;
    else reject("today", today);
  }
  const drawer = q.get("drawer");
  if (drawer !== null) {
    if (drawer === "open") params.drawer = drawer;
    else reject("drawer", drawer);
  }
  const lamp = q.get("lamp");
  if (lamp !== null) {
    if (lamp === "sweep") params.lamp = lamp;
    else reject("lamp", lamp);
  }

  document.documentElement.setAttribute("data-dev-preview", SENTINEL);
  return params;
}
