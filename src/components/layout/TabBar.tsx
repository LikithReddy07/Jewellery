import { forwardRef, type ComponentType } from "react";
import { m } from "framer-motion";
import { useLocation } from "react-router";
import { copy, plural } from "../../lib/copy";
import { cx } from "../../lib/cx";
import { useHeldCount } from "../../lib/fly";
import { springs, useCalmMotion } from "../../lib/motion";
import { useBag } from "../../state/bag-context";
import { useSaved } from "../../state/saved-context";
import { BAG_OVERLAY, useUi } from "../../state/ui-context";
import { BAG_DRAWER_ID } from "../bag/BagDrawer";
import { CountBadge } from "../ui/CountBadge";
import { IconArches, IconHeart, IconHome, IconMarigold, IconPotli, type IconProps } from "../ui/icons";
import { plainClick } from "../../lib/plain-click";
import { PageLink } from "../ui/PageLink";

// The phone and tablet tab bar (design 1.10 Shell, 7.2 moment 9), the bottom row of BottomStack:
// 64px plus the bottom safe-area inset, five tabs with original line icons, and one gold dot that
// slides to the active tab. The Bag tab opens the drawer instead of navigating (6.9); on /bag/,
// where it shows as active, it brings the page back to its top. Its badge takes each added piece
// as the flight lands (7.2 moment 6).

interface Tab {
  to: string;
  label: string;
  Icon: ComponentType<IconProps>;
  active: (pathname: string) => boolean;
}

const TABS: Tab[] = [
  { to: "/", label: copy.nav.home, Icon: IconHome, active: (p) => p === "/" },
  { to: "/occasions/", label: copy.nav.occasions, Icon: IconMarigold, active: (p) => p.startsWith("/occasions/") },
  { to: "/collections/", label: copy.nav.collections, Icon: IconArches, active: (p) => p.startsWith("/collections/") },
  { to: "/saved/", label: copy.nav.saved, Icon: IconHeart, active: (p) => p === "/saved/" },
  { to: "/bag/", label: copy.nav.bag, Icon: IconPotli, active: (p) => p === "/bag/" },
];

const SAVED_TAB = 3;
const BAG_TAB = 4;

export const TabBar = forwardRef<HTMLElement>(function TabBar(_props, ref) {
  const { pathname } = useLocation();
  const { count } = useBag();
  const held = useHeldCount();
  const saved = useSaved();
  const { openBag, isOpen } = useUi();
  const calm = useCalmMotion();
  const index = TABS.findIndex((tab) => tab.active(pathname));
  const bagOpen = isOpen(BAG_OVERLAY);
  const onBagPage = pathname === "/bag/";

  return (
    <nav ref={ref} aria-label={copy.shell.tabsNav} className="tabbar">
      <m.span
        aria-hidden="true"
        className="tabbar-indicator"
        initial={false}
        animate={{ x: `${Math.max(index, 0) * 100}%`, opacity: index < 0 ? 0 : 1 }}
        transition={calm ? { duration: 0 } : springs.ui}
      >
        <span className="tabbar-dot" />
      </m.span>
      <ul className="grid h-[64px] grid-cols-5">
        {TABS.map((tab, i) => {
          const current = i === index;
          const label =
            i === BAG_TAB ? plural(count, ...copy.bag.buttonName) : i === SAVED_TAB ? plural(saved.count, ...copy.saved.buttonName) : undefined;
          const bagTab = i === BAG_TAB;
          return (
            <li key={tab.to} className="flex">
              <PageLink
                to={tab.to}
                aria-current={current ? "page" : undefined}
                aria-label={label}
                aria-haspopup={bagTab && !onBagPage ? "dialog" : undefined}
                aria-expanded={bagTab && !onBagPage ? bagOpen : undefined}
                aria-controls={bagTab && bagOpen ? BAG_DRAWER_ID : undefined}
                data-bag-target={bagTab ? "" : undefined}
                className={cx("tabbar-tab", current && "is-current")}
                onClick={
                  bagTab
                    ? (e) => {
                        if (!plainClick(e)) return;
                        e.preventDefault();
                        openBag();
                      }
                    : undefined
                }
              >
                <span className="relative">
                  <tab.Icon size={24} />
                  {i === SAVED_TAB && <CountBadge count={saved.count} tone="ruby" className="absolute -right-2.5 -top-1.5" />}
                  {bagTab && <CountBadge count={Math.max(0, count - held)} className="absolute -right-2.5 -top-1.5" />}
                </span>
                <span className="text-[12px] font-semibold leading-none tracking-[0.02em]">{tab.label}</span>
              </PageLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
});
