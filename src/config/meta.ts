import type { Catalog, Photo } from "./content.types.ts";
import { copy, plural } from "../lib/copy.ts";
import { SIZES } from "../lib/images.ts";
import { lookOffer } from "../lib/looks.ts";
import { groupINR } from "../lib/money.ts";

// Routes and per-route meta (design 2.1, 5.2). Pure: the build writes this into every route's HTML
// for link previews, and the app sets document.title from the same function, so they agree.

export type StaticRouteKind = "home" | "collections" | "occasions" | "looks" | "bag" | "saved" | "how-it-works" | "faq" | "visit" | "404";
export type EntityRouteKind = "collection" | "occasion" | "look" | "piece";

/** `path` is relative to the base and ends in "/" (the home path is ""). */
export type Route = { kind: StaticRouteKind; path: string } | { kind: EntityRouteKind; path: string; slug: string };

export interface RouteMeta {
  path: string;
  title: string;
  /** At most 160 characters. */
  description: string;
  /** The image under dist/og/, its alt text, and the photo the build composites into it (design 5.4). */
  ogImage: { file: string; alt: string; photo: Photo };
  /** The photo the page opens with and the sizes its <img> uses, which the route file preloads (design 5.5). null when the page opens without one. */
  lcpImage: { photo: Photo; sizes: string } | null;
  robots: string;
  /** siteUrl + path, with no query string. null on the 404 page. */
  canonical: string | null;
  inSitemap: boolean;
}

/** Written to dist/404.html. GitHub Pages serves it for every unknown path. */
export const NOT_FOUND_ROUTE: Route = { kind: "404", path: "404.html" };

/** Every route that gets its own HTML file, in the order of design 2.1. Visit only exists while the studio is enabled. */
export function allRoutes(catalog: Catalog): Route[] {
  const routes: Route[] = [
    { kind: "home", path: "" },
    { kind: "collections", path: "collections/" },
    ...catalog.collections.map((c): Route => ({ kind: "collection", path: c.path, slug: c.slug })),
    { kind: "occasions", path: "occasions/" },
    ...catalog.occasions.map((o): Route => ({ kind: "occasion", path: o.path, slug: o.slug })),
    { kind: "looks", path: "looks/" },
    ...catalog.looks.map((l): Route => ({ kind: "look", path: l.path, slug: l.slug })),
    ...catalog.pieces.map((p): Route => ({ kind: "piece", path: p.path, slug: p.slug })),
    { kind: "bag", path: "bag/" },
    { kind: "saved", path: "saved/" },
    { kind: "how-it-works", path: "how-it-works/" },
    { kind: "faq", path: "faq/" },
  ];
  if (catalog.site.studio.enabled) routes.push({ kind: "visit", path: "visit/" });
  return routes;
}

/**
 * The route for an app path relative to the base ("" for home, "collections/temple-kemp/"), or the
 * 404 route for anything without a file of its own, so the app's document.title always matches
 * the HTML file GitHub Pages serves for that URL.
 */
export function routeForPath(path: string, catalog: Catalog): Route {
  return allRoutes(catalog).find((route) => route.path === path) ?? NOT_FOUND_ROUTE;
}

/** Longer descriptions are cut at the last space before character 157, and "…" is appended. */
export function clampDescription(text: string): string {
  const cps = [...text];
  if (cps.length <= 160) return text;
  const head = cps.slice(0, 157).join("");
  const cut = head.lastIndexOf(" ");
  return `${cut > 0 ? head.slice(0, cut) : head}…`;
}

export function routeMeta(route: Route, catalog: Catalog): RouteMeta {
  const { site } = catalog;
  const brand = site.brand.name; // titles keep the full name; only the wordmark uses shortName
  const days = plural(site.booking.rentalDays, "1 day", "{n} days");
  const pieces = (n: number) => plural(n, ...copy.pieces.count);
  const defaultRobots = site.seo.indexable ? "index, follow" : "noindex, follow";

  /** `options.lcp` is set when the page opens with `photo`: the sizes its <img> renders with. */
  const meta = (
    title: string,
    description: string,
    photo: Photo,
    file: string,
    options: { robots?: string; inSitemap?: boolean; lcp?: string } = {},
  ): RouteMeta => ({
    path: route.path,
    title,
    description: clampDescription(description),
    ogImage: { file, alt: `${photo.alt} · ${brand}`, photo },
    lcpImage: options.lcp === undefined ? null : { photo, sizes: options.lcp },
    robots: options.robots ?? defaultRobots,
    canonical: route.kind === "404" ? null : `${site.siteUrl}${route.path}`,
    inSitemap: options.inSitemap ?? true,
  });
  const hero = site.home.heroPhoto;
  const notFound = (): RouteMeta => ({
    ...meta(`Page not found · ${brand}`, "This page isn't in the showcase.", hero, "home.jpg", { robots: "noindex, nofollow", inSitemap: false }),
    path: NOT_FOUND_ROUTE.path,
    canonical: null,
  });

  switch (route.kind) {
    case "home":
      return meta(`${brand} · ${site.seo.homeTitle}`, site.brand.description, hero, "home.jpg", { lcp: SIZES.hero });
    case "collections": {
      const count = plural(catalog.collections.length, ...copy.collections.count);
      const min = Math.min(...catalog.pieces.map((p) => p.rent));
      return meta(
        `Collections · ${brand}`,
        `${count} of one-gram gold jewellery to rent for your function, from ₹${groupINR(min)} for ${days}.`,
        hero,
        "home.jpg",
      );
    }
    case "collection": {
      const c = catalog.collections.find((x) => x.slug === route.slug);
      if (!c) return notFound();
      const tail =
        c.minRent === null ? copy.collection.empty : `${pieces(c.pieceCodes.length)} to rent from ₹${groupINR(c.minRent)} for ${days}.`;
      return meta(`${c.name} · ${brand}`, `${c.story} ${tail}`, c.cover, `c-${c.slug}.jpg`, { lcp: SIZES.headerCover });
    }
    case "occasions":
      return meta(
        `Shop by occasion · ${brand}`,
        "Jewellery on rent for weddings, half-saree functions, rangapraveshas, festivals and more.",
        hero,
        "home.jpg",
      );
    case "occasion": {
      const o = catalog.occasions.find((x) => x.slug === route.slug);
      if (!o) return notFound();
      return meta(`${o.name} jewellery on rent · ${brand}`, o.blurb, o.image, `o-${o.slug}.jpg`, { lcp: SIZES.headerCover });
    }
    case "looks":
      return meta(`Complete looks · ${brand}`, "Full sets chosen to go together, booked in one go.", hero, "home.jpg");
    case "look": {
      const l = catalog.looks.find((x) => x.slug === route.slug);
      if (!l) return notFound();
      const offer = lookOffer(l, catalog);
      const price = offer.kind === "set" ? `, ₹${groupINR(offer.setRent)} for the set` : "";
      return meta(`${l.name} · ${brand}`, `${l.story} ${pieces(l.pieces.length)}${price}.`, l.cover, `l-${l.slug}.jpg`, {
        lcp: SIZES.headerCover,
      });
    }
    case "piece": {
      const p = catalog.pieces.find((x) => x.slug === route.slug);
      if (!p) return notFound();
      return meta(
        `${p.name} (${p.code}) · ${brand}`,
        `Rent for ₹${groupINR(p.rent)} for ${days}. Refundable deposit ₹${groupINR(p.deposit)}. ${p.description}`,
        p.photos[0],
        `p-${p.slug}.jpg`,
        { lcp: SIZES.pieceMain },
      );
    }
    case "bag":
      return meta(`Picks from ${brand}`, "Pieces picked for a function. Open to see photos, prices and dates.", hero, "home.jpg", {
        robots: "noindex, follow",
        inSitemap: false,
      });
    case "saved":
      return meta(`Saved pieces · ${brand}`, "Your saved pieces.", hero, "home.jpg", { robots: "noindex, follow", inSitemap: false });
    case "how-it-works":
      return meta(
        `How renting works · ${brand}`,
        "Pick pieces, book on WhatsApp, collect the day before and return the day after.",
        hero,
        "home.jpg",
      );
    case "faq":
      return meta(`Questions · ${brand}`, "Deposits, delivery, cleaning and more.", hero, "home.jpg");
    case "visit": {
      const { enabled, address, hours } = site.studio;
      if (!enabled || address === undefined || hours === undefined) return notFound();
      // The page opens with the hero photo in its header band (VisitPage), so the route file preloads it.
      return meta(`Visit the studio · ${brand}`, `${address}. ${hours}.`, hero, "home.jpg", { lcp: SIZES.headerCover });
    }
    case "404":
      return notFound();
  }
}
