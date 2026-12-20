import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation } from "react-router";
import { catalog } from "../../config/catalog";
import { routeForPath, routeMeta } from "../../config/meta";
import { useUi } from "../../state/ui-context";
import { routeAnnouncer } from "./route-events";

/**
 * Route changes for assistive tech (design 10.2). On every pathname change it sets document.title
 * from routeMeta, the same function that wrote the route's HTML file. Once the new page's
 * PageTitle has mounted (review finding 12), it moves focus to that <h1> without scrolling and
 * announces the title in the polite live region. The first page load does neither.
 */
export function RouteAnnouncer() {
  const { pathname } = useLocation();
  const { announce } = useUi();
  const last = useRef<string | null>(null);
  const pending = useRef<string | null>(null);

  useLayoutEffect(() => {
    const title = routeMeta(routeForPath(pathname.replace(/^\//, ""), catalog), catalog).title;
    document.title = title;
    if (last.current !== null && last.current !== pathname) pending.current = title;
    last.current = pathname;
  }, [pathname]);

  useEffect(
    () =>
      routeAnnouncer.onReady((title) => {
        const text = pending.current;
        if (text === null) return;
        pending.current = null;
        title.focus({ preventScroll: true });
        announce(text);
      }),
    [announce],
  );

  return null;
}
