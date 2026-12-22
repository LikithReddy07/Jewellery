import type { ComponentType } from "react";
import { matchRoutes, type RouteObject } from "react-router";
import { collectionBySlug, lookBySlug, occasionBySlug, pieceBySlug, site } from "../config/catalog";

// Route chunks (design 3.4, 10.1). Each page has one loader; React.lazy uses the same function as
// the hover, focus and idle prefetches, so a page is only ever imported once.

type PageModule = { default: ComponentType };
type Loader = () => Promise<PageModule>;
export interface PageLoader extends Loader {
  /** The module once its import has resolved, so its page can render without suspending (src/App.tsx). */
  loaded: PageModule | null;
}

/** Idempotent. A failed import is forgotten, so a later navigation tries again. */
function once(load: Loader): PageLoader {
  let pending: Promise<PageModule> | null = null;
  const loader: PageLoader = Object.assign(
    () => {
      if (!pending) {
        const attempt = load();
        pending = attempt;
        attempt.then(
          (module) => {
            loader.loaded = module;
          },
          () => {
            if (pending === attempt) pending = null;
          },
        );
      }
      return pending;
    },
    { loaded: null },
  );
  return loader;
}

export const routeLoaders = {
  home: once(() => import("../pages/HomePage")),
  collections: once(() => import("../pages/CollectionsPage")),
  collection: once(() => import("../pages/CollectionPage")),
  occasions: once(() => import("../pages/OccasionsPage")),
  occasion: once(() => import("../pages/OccasionPage")),
  looks: once(() => import("../pages/LooksPage")),
  look: once(() => import("../pages/LookPage")),
  piece: once(() => import("../pages/PiecePage")),
  bag: once(() => import("../pages/BagPage")),
  saved: once(() => import("../pages/SavedPage")),
  howItWorks: once(() => import("../pages/HowItWorksPage")),
  faq: once(() => import("../pages/FaqPage")),
  visit: once(() => import("../pages/VisitPage")),
  notFound: once(() => import("../pages/NotFoundPage")),
};

export type PageKey = keyof typeof routeLoaders;

/** The app's routes (design 2.1), relative to the router's basename. Visit exists only while the studio is enabled. */
export const PAGE_ROUTES: ReadonlyArray<{ path: string; page: PageKey }> = [
  { path: "/", page: "home" },
  { path: "/collections/", page: "collections" },
  { path: "/collections/:slug/", page: "collection" },
  { path: "/occasions/", page: "occasions" },
  { path: "/occasions/:slug/", page: "occasion" },
  { path: "/looks/", page: "looks" },
  { path: "/looks/:slug/", page: "look" },
  { path: "/piece/:slug/", page: "piece" },
  { path: "/bag/", page: "bag" },
  { path: "/saved/", page: "saved" },
  { path: "/how-it-works/", page: "howItWorks" },
  { path: "/faq/", page: "faq" },
  ...(site.studio.enabled ? [{ path: "/visit/", page: "visit" as const }] : []),
];

const ROUTE_OBJECTS: RouteObject[] = PAGE_ROUTES.map((r) => ({ path: r.path, handle: r.page }));

/** The lookup each slug route's page makes (src/pages): a slug the catalogue doesn't have renders the not-found page. */
const SLUG_LOOKUPS: Partial<Record<PageKey, (slug: string) => unknown>> = {
  collection: collectionBySlug,
  occasion: occasionBySlug,
  look: lookBySlug,
  piece: pieceBySlug,
};

/**
 * The page a pathname renders and its slug, if its route has one. A path no route matches is
 * "notFound", and so is a slug the catalogue doesn't have, which its page would render as the
 * not-found page anyway.
 */
export function matchPage(pathname: string): { page: PageKey; slug?: string } {
  const matches = matchRoutes(ROUTE_OBJECTS, pathname);
  const last = matches?.[matches.length - 1];
  const page = last?.route.handle as PageKey | undefined;
  if (!last || !page) return { page: "notFound" };
  const { slug } = last.params;
  const lookup = SLUG_LOOKUPS[page];
  if (lookup && (slug === undefined || !lookup(slug))) return { page: "notFound" };
  return { page, slug };
}

/** The page a pathname renders, or "notFound" for an unknown path or slug. */
export function pageForPath(pathname: string): PageKey {
  return matchPage(pathname).page;
}

function load(page: PageKey): void {
  // A failed prefetch is not an error. The navigation itself shows RouteErrorBoundary if it fails.
  routeLoaders[page]().catch(() => undefined);
}

/**
 * The chunk for the document's own page, before the first render (src/main.tsx). The route file
 * modulepreloads it, so this rarely waits, and the first commit then holds the page and its LCP
 * photo instead of the skeleton, which painted first and pushed the photo a commit later (design
 * 10.1). main.tsx waits for it for a second at most. An unknown slug loads the not-found page's
 * chunk, which 404.html preloads, not its route's. `pathname` includes the base.
 */
export function loadFirstPage(pathname: string): Promise<unknown> {
  const inApp = pathname.startsWith(site.base) ? pathname.slice(site.base.length - 1) : pathname;
  return routeLoaders[pageForPath(inApp)]();
}

/** Starts loading the chunk for an in-app path ("/collections/temple-kemp/?type=earrings" works too). */
export function prefetchPath(to: string): void {
  load(pageForPath(to.split(/[?#]/)[0]));
}

/** After the first load, when the browser is idle (design 10.1). */
export function prefetchWhenIdle(pages: readonly PageKey[]): void {
  const run = () => pages.forEach(load);
  if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(run, { timeout: 3000 });
  else setTimeout(run, 1200); // Safari has no requestIdleCallback
}
