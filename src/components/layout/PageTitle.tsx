import { useLayoutEffect, useRef, type ReactNode } from "react";
import { cx } from "../../lib/cx";
import { routeAnnouncer } from "./route-events";

/**
 * Every page's single <h1> (review finding 12). When it mounts, the route change is complete: the
 * old page has faded out and the new chunk has loaded. RouteAnnouncer then focuses it and announces
 * the title, and ScrollManager restores a scroll position or resolves a #hash.
 */
export function PageTitle({ children, className, id }: { children: ReactNode; className?: string; id?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    if (ref.current) routeAnnouncer.ready(ref.current);
  }, []);
  return (
    <h1 ref={ref} id={id} tabIndex={-1} className={cx("page-title", className)}>
      {children}
    </h1>
  );
}
