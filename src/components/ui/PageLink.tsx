import { forwardRef, useContext, type MouseEvent } from "react";
import { Link, useLocation, useNavigate, type LinkProps } from "react-router";
import { prefetchPath } from "../../lib/prefetch";
import { OverlayContext, useUi } from "../../state/ui-context";

// Every in-app link (design 2.2, 3.4). It prefetches the target page's chunk on pointerenter,
// focus and touchstart. Inside an overlay, a plain click empties the overlay stack and navigates
// with replace, so the overlay's own history entry is swapped out and no stale entry stays behind.

export interface PageLinkProps extends Omit<LinkProps, "to" | "target"> {
  /** A path inside the app with a trailing slash, for example "/collections/temple-kemp/". */
  to: string;
}

const plainClick = (e: MouseEvent) => e.button === 0 && !e.metaKey && !e.altKey && !e.ctrlKey && !e.shiftKey;

export const PageLink = forwardRef<HTMLAnchorElement, PageLinkProps>(function PageLink(
  { to, onClick, onPointerEnter, onFocus, onTouchStart, ...rest },
  ref,
) {
  const overlay = useContext(OverlayContext);
  const { closeAll } = useUi();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const prefetch = () => prefetchPath(to);

  return (
    <Link
      ref={ref}
      to={to}
      onPointerEnter={(e) => {
        prefetch();
        onPointerEnter?.(e);
      }}
      onFocus={(e) => {
        prefetch();
        onFocus?.(e);
      }}
      onTouchStart={(e) => {
        prefetch();
        onTouchStart?.(e);
      }}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || overlay === null || !plainClick(e)) return;
        e.preventDefault();
        const opener = closeAll();
        navigate(to, { replace: true });
        // The same page: no new <h1> will take focus, so give it back to the opener (design 3.4).
        if (to.split(/[?#]/)[0] === pathname) {
          const target = opener && opener.isConnected ? opener : document.getElementById("main");
          target?.focus({ preventScroll: true });
        }
      }}
      {...rest}
    />
  );
});
