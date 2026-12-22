import { promises as fs } from "node:fs";
import path from "node:path";
import type { Manifest, Rollup } from "vite";
import type { Catalog, Photo, Site } from "../../src/config/content.types.ts";
import { NOT_FOUND_ROUTE, allRoutes, routeMeta, type Route, type RouteMeta } from "../../src/config/meta.ts";
import { PHOTO_RE } from "../../src/lib/codes.ts";
import { escapeXml, hasMarker, headBlock, html, joinHtml, replaceMarker, type SafeHtml } from "./html.ts";
import { writeOgImages, type OgJob } from "./og-images.ts";

// The pages step (design 5.1–5.7). After Vite has written dist/, dist/index.html is the template
// for one HTML file per route, each with its own meta, preloads and noscript line. Then come
// 404.html, the link-preview images, sitemap.xml and robots.txt. Every failure throws, which fails
// `vite build`: a half-written dist must never deploy (design 5.8).

const MARKERS = ["head", "preload", "noscript"] as const;
const HTML_TAG = '<html lang="en-IN">';
const HTML_TAG_NO_NOTICE = '<html lang="en-IN" data-demo-notice="off">';
const CHARSET = '<meta charset="UTF-8" />';
const OG_FILE_RE = /^[a-z0-9-]+\.jpg$/;

/**
 * Design 5.7. The build adds it, not index.html, because the dev server's React Refresh preamble
 * is an inline script that this policy blocks. The policy is a literal in the template, so its
 * quotes reach the file as written.
 */
const CSP_META = html`<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; media-src 'none'; object-src 'none'; frame-src 'none'; worker-src 'none'; manifest-src 'self'; base-uri 'self'; form-action 'none'" />`;

/** The Fontsource files that get preloaded (design 1.4). Their hashed names come from the bundle. */
const FONTS = {
  display: "bodoni-moda-latin-opsz-normal.woff2",
  sans: "manrope-latin-wght-normal.woff2",
  displayItalic: "bodoni-moda-latin-opsz-italic.woff2",
} as const;

/**
 * The lazy page module src/App.tsx renders for each kind of route (src/lib/prefetch.ts). The route
 * file modulepreloads its chunk and that chunk's static imports, so they download with the entry
 * instead of after it (design 5.5). A module that isn't a chunk of its own fails the build.
 */
const PAGE_MODULE: Record<Route["kind"], string> = {
  home: "src/pages/HomePage.tsx",
  collections: "src/pages/CollectionsPage.tsx",
  collection: "src/pages/CollectionPage.tsx",
  occasions: "src/pages/OccasionsPage.tsx",
  occasion: "src/pages/OccasionPage.tsx",
  looks: "src/pages/LooksPage.tsx",
  look: "src/pages/LookPage.tsx",
  piece: "src/pages/PiecePage.tsx",
  bag: "src/pages/BagPage.tsx",
  saved: "src/pages/SavedPage.tsx",
  "how-it-works": "src/pages/HowItWorksPage.tsx",
  faq: "src/pages/FaqPage.tsx",
  visit: "src/pages/VisitPage.tsx",
  "404": "src/pages/NotFoundPage.tsx",
};

/** `parts` resolved under `dist`, which must already be absolute. Throws unless the result is inside it (design 5.1). */
export function safeJoin(dist: string, ...parts: string[]): string {
  const p = path.resolve(dist, ...parts);
  if (!p.startsWith(dist + path.sep)) throw new Error(`Refusing to write outside dist: ${p}`);
  return p;
}

function fontFile(bundle: Rollup.OutputBundle, name: string): string {
  const asset = Object.values(bundle).find((out) => out.type === "asset" && out.names.includes(name));
  if (!asset) throw new Error(`Font asset ${name} not found in the bundle.`);
  return asset.fileName;
}

/** `crossorigin` is required: fonts are always fetched in CORS mode, and a preload without it is fetched twice. */
const fontPreload = (base: string, file: string): SafeHtml =>
  html`<link rel="preload" href="${base}${file}" as="font" type="font/woff2" crossorigin>`;

const insertAt = (page: string, index: number, text: string): string => page.slice(0, index) + text + page.slice(index);

/**
 * The build-only additions to index.html (design 4.6, 5.7): the CSP meta right after
 * <meta charset>, before anything that loads a resource, and preloads for the two fonts every
 * route uses, next to the route's own preloads.
 */
export function addBuildTags(page: string, base: string, bundle: Rollup.OutputBundle): string {
  const fonts = joinHtml([fontPreload(base, fontFile(bundle, FONTS.display)), fontPreload(base, fontFile(bundle, FONTS.sans))]);
  const preload = page.indexOf("<!--site:preload-->");
  if (preload < 0) throw new Error("index.html is missing the <!--site:preload--> markers.");
  const withFonts = insertAt(page, preload, `${fonts.value}\n    `);
  const charset = withFonts.indexOf(CHARSET);
  if (charset < 0) throw new Error(`index.html needs ${CHARSET} at the top of <head>, so the CSP meta can follow it.`);
  return insertAt(withFonts, charset + CHARSET.length, `\n    ${CSP_META.value}`);
}

async function readManifest(dist: string): Promise<Manifest> {
  let text: string;
  try {
    text = await fs.readFile(path.join(dist, ".vite", "manifest.json"), "utf8");
  } catch (e) {
    if ((e as NodeJS.ErrnoException | null)?.code === "ENOENT") {
      throw new Error("The build manifest dist/.vite/manifest.json is missing. Keep build.manifest: true in configs/vite.config.ts.");
    }
    throw e;
  }
  return JSON.parse(text) as Manifest;
}

/** A manifest entry's file and, recursively, the files of its static imports. */
function chunkFiles(manifest: Manifest, key: string, seen: Set<string> = new Set()): string[] {
  if (seen.has(key)) return [];
  seen.add(key);
  const chunk = manifest[key];
  if (!chunk) throw new Error(`Build manifest has no entry for ${key}.`);
  return [chunk.file, ...(chunk.imports ?? []).flatMap((dep) => chunkFiles(manifest, dep, seen))];
}

interface PageContext {
  site: Site;
  /** Vite's base, for the files Vite wrote. */
  assetBase: string;
  manifest: Manifest;
  /** The entry chunk and its static imports, which index.html already loads. */
  indexFiles: ReadonlySet<string>;
  italicFont: string;
}

/** What a browser without imagesrcset fetches: the 800w candidate when the srcset has it, else the master. */
function fallbackHref(photo: Photo): string {
  const candidate = photo.srcSet.split(", ").find((c) => c.endsWith(" 800w"));
  return candidate ? candidate.slice(0, -" 800w".length) : photo.src;
}

/** Fonts, the LCP photo and the page chunk, in that order (design 5.5). */
function preloadBlock(route: Route, meta: RouteMeta, ctx: PageContext): SafeHtml {
  const tags: SafeHtml[] = [];
  // Piece pages show the local names in Display italic above the fold; a late swap could re-wrap that line (design 1.4).
  if (route.kind === "piece") tags.push(fontPreload(ctx.assetBase, ctx.italicFont));
  if (meta.lcpImage) {
    // Same srcset and sizes as the page's <img>, or the browser downloads the photo twice.
    const { photo, sizes } = meta.lcpImage;
    tags.push(
      html`<link rel="preload" as="image" fetchpriority="high" imagesrcset="${photo.srcSet}" imagesizes="${sizes}" href="${fallbackHref(photo)}">`,
    );
  }
  for (const file of chunkFiles(ctx.manifest, PAGE_MODULE[route.kind])) {
    if (!ctx.indexFiles.has(file)) tags.push(html`<link rel="modulepreload" crossorigin href="${ctx.assetBase}${file}">`);
  }
  return joinHtml(tags);
}

/**
 * The only external link written at build time, with the same rel as every runtime link (design
 * 5.2). It opens with the route's title, which names the brand on every route.
 */
function noscriptBlock(meta: RouteMeta, site: Site): SafeHtml {
  const number = site.contact.whatsapp;
  return html`<p class="noscript">${meta.title}. This catalogue needs JavaScript. You can still message us on WhatsApp: <a href="https://wa.me/${number}" rel="noopener noreferrer">wa.me/${number}</a></p>`;
}

function checkTemplate(template: string): void {
  for (const name of MARKERS) {
    if (!hasMarker(template, name)) throw new Error(`index.html is missing the <!--site:${name}--> markers.`);
  }
  if (!template.includes(HTML_TAG)) throw new Error(`index.html must start with ${HTML_TAG}.`);
}

function renderPage(template: string, route: Route, meta: RouteMeta, ctx: PageContext): string {
  const blocks: Array<[(typeof MARKERS)[number], SafeHtml]> = [
    ["head", headBlock(meta, ctx.site)],
    ["preload", preloadBlock(route, meta, ctx)],
    ["noscript", noscriptBlock(meta, ctx.site)],
  ];
  let page = template;
  for (const [name, block] of blocks) {
    const next = replaceMarker(page, name, block);
    if (next === null) throw new Error(`index.html is missing the <!--site:${name}--> markers.`);
    page = next;
  }
  // With the notice off, --notice-h is 0 from the first paint (design 1.7).
  return ctx.site.showDemoNotice ? page : page.replace(HTML_TAG, HTML_TAG_NO_NOTICE);
}

/** dist/<path>index.html, or dist/404.html. */
function routeFile(dist: string, route: Route): string {
  return route.kind === "404" ? safeJoin(dist, route.path) : safeJoin(dist, route.path, "index.html");
}

/** "photos/…webp" from a photo's URL under the base. PHOTO_RE allows no "..", so the read stays in public/photos. */
function photoPath(photo: Photo, base: string): string {
  const src = photo.src.startsWith(base) ? photo.src.slice(base.length) : photo.src;
  if (!PHOTO_RE.test(src)) throw new Error(`Refusing to read ${photo.src}: it isn't a photo under ${base}photos/.`);
  return src;
}

/** One job per file under dist/og/. Routes share home.jpg, and each file is made once (design 5.4). */
function ogJobs(metas: readonly RouteMeta[], dist: string, publicDir: string, base: string): OgJob[] {
  const jobs = new Map<string, OgJob>();
  for (const { ogImage } of metas) {
    if (jobs.has(ogImage.file)) continue;
    if (!OG_FILE_RE.test(ogImage.file)) throw new Error(`Refusing to write og/${ogImage.file}: it isn't a plain .jpg name.`);
    const src = photoPath(ogImage.photo, base);
    jobs.set(ogImage.file, {
      file: ogImage.file,
      source: path.join(publicDir, ...src.split("/")),
      label: `public/${src}`,
      out: safeJoin(dist, "og", ogImage.file),
    });
  }
  return [...jobs.values()];
}

/** Every route marked inSitemap (design 2.1, 5.6). It is written even while seo.indexable is false. */
function sitemapXml(siteUrl: string, metas: readonly RouteMeta[]): string {
  const urls = metas.filter((m) => m.inSitemap).map((m) => `  <url><loc>${escapeXml(siteUrl + m.path)}</loc></url>`);
  return ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...urls, "</urlset>", ""].join("\n");
}

/**
 * Never `Disallow: /` (design 5.6): crawlers must be able to fetch a page to see its noindex, and
 * some link-preview fetchers honour robots.txt. The robots meta on every page keeps the demo out of
 * search results.
 */
function robotsTxt(site: Site): string {
  const lines = ["User-agent: *", "Allow: /"];
  if (site.seo.indexable) lines.push(`Sitemap: ${site.siteUrl}sitemap.xml`);
  return `${lines.join("\n")}\n`;
}

export interface PagesOptions {
  catalog: Catalog;
  /** The build's output directory. */
  dist: string;
  /** Vite's base, for the files Vite wrote. */
  assetBase: string;
  /** The public directory, which holds the photos. */
  publicDir: string;
  /** content/brand/og-base.png */
  ogBase: string;
  bundle: Rollup.OutputBundle;
  /** Leave dist/.vite/ in place for the verification budget script (SITE_KEEP_MANIFEST=1). */
  keepManifest: boolean;
}

export async function writePages(options: PagesOptions): Promise<void> {
  const dist = path.resolve(options.dist);
  const { catalog } = options;
  const { site } = catalog;
  const template = await fs.readFile(path.join(dist, "index.html"), "utf8");
  checkTemplate(template);
  const manifest = await readManifest(dist);
  const ctx: PageContext = {
    site,
    assetBase: options.assetBase,
    manifest,
    indexFiles: new Set(chunkFiles(manifest, "index.html")),
    italicFont: fontFile(options.bundle, FONTS.displayItalic),
  };

  const pages = [...allRoutes(catalog), NOT_FOUND_ROUTE].map((route) => ({ route, meta: routeMeta(route, catalog) }));
  for (const { route, meta } of pages) {
    const file = routeFile(dist, route);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, renderPage(template, route, meta, ctx));
  }

  const metas = pages.map((p) => p.meta);
  await writeOgImages(ogJobs(metas, dist, options.publicDir, site.base), await fs.readFile(options.ogBase));
  await fs.writeFile(safeJoin(dist, "sitemap.xml"), sitemapXml(site.siteUrl, metas));
  await fs.writeFile(safeJoin(dist, "robots.txt"), robotsTxt(site));
  // The manifest only serves this step, so it isn't deployed (design 5.5).
  if (!options.keepManifest) await fs.rm(safeJoin(dist, ".vite"), { recursive: true, force: true });
}
