import type { Site } from "../../src/config/content.types.ts";
import type { RouteMeta } from "../../src/config/meta.ts";

// The only HTML builder for build output (design 5.3, 11.2). Every interpolated string or number is
// escaped; only SafeHtml, which html`` itself makes, passes through. Attribute values are always
// double-quoted in the templates, so escaping the five characters below is enough.

const MAP: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export const escapeHtml = (s: string): string => s.replace(/[&<>"']/g, (c) => MAP[c]);

/** The same five entities are valid XML (sitemap.xml). */
export const escapeXml = escapeHtml;

export class SafeHtml {
  readonly value: string;
  constructor(value: string) {
    this.value = value;
  }
  toString(): string {
    return this.value;
  }
}

type Interpolation = string | number | SafeHtml | readonly SafeHtml[];

function render(value: Interpolation): string {
  if (value instanceof SafeHtml) return value.value;
  if (Array.isArray(value)) return value.map((v) => render(v)).join("");
  return escapeHtml(String(value));
}

export function html(strings: TemplateStringsArray, ...values: Interpolation[]): SafeHtml {
  let out = strings[0];
  values.forEach((value, i) => {
    out += render(value) + strings[i + 1];
  });
  return new SafeHtml(out);
}

/**
 * The route's head block (design 5.2), in order: title, description, canonical (not on 404), robots,
 * then the Open Graph and Twitter tags. URLs are built from the validated siteUrl and still escaped.
 */
export function headBlock(meta: RouteMeta, site: Site): SafeHtml {
  const url = meta.canonical ?? `${site.siteUrl}${meta.path}`;
  const image = `${site.siteUrl}og/${meta.ogImage.file}`;
  const tags: SafeHtml[] = [
    html`<title>${meta.title}</title>`,
    html`<meta name="description" content="${meta.description}" />`,
    ...(meta.canonical ? [html`<link rel="canonical" href="${meta.canonical}" />`] : []),
    html`<meta name="robots" content="${meta.robots}" />`,
    html`<meta property="og:type" content="website" />`,
    html`<meta property="og:site_name" content="${site.brand.name}" />`,
    html`<meta property="og:locale" content="en_IN" />`,
    html`<meta property="og:title" content="${meta.title}" />`,
    html`<meta property="og:description" content="${meta.description}" />`,
    html`<meta property="og:url" content="${url}" />`,
    html`<meta property="og:image" content="${image}" />`,
    html`<meta property="og:image:type" content="image/jpeg" />`,
    html`<meta property="og:image:width" content="1200" />`,
    html`<meta property="og:image:height" content="630" />`,
    html`<meta property="og:image:alt" content="${meta.ogImage.alt}" />`,
    html`<meta name="twitter:card" content="summary_large_image" />`,
    html`<meta name="twitter:title" content="${meta.title}" />`,
    html`<meta name="twitter:description" content="${meta.description}" />`,
    html`<meta name="twitter:image" content="${image}" />`,
  ];
  return new SafeHtml(tags.map((t) => t.value).join("\n    "));
}

/** Replaces the content between `<!--kn:{name}-->` and `<!--/kn:{name}-->`, keeping the markers for the pages step. */
export function fillMarker(page: string, name: string, content: SafeHtml): string | null {
  const open = `<!--kn:${name}-->`;
  const close = `<!--/kn:${name}-->`;
  const start = page.indexOf(open);
  const end = page.indexOf(close, start + open.length);
  if (start < 0 || end < 0) return null;
  return page.slice(0, start + open.length) + content.value + page.slice(end);
}
