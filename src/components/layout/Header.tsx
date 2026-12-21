import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import { site } from "../../config/catalog";
import { copy, fill, plural } from "../../lib/copy";
import { cx } from "../../lib/cx";
import { useCalmMotion } from "../../lib/motion";
import { LAPTOP, matchesNow } from "../../lib/useMediaQuery";
import { enquiryText, waUrl } from "../../lib/whatsapp";
import { useBag } from "../../state/bag-context";
import { useSaved } from "../../state/saved-context";
import { useUi } from "../../state/ui-context";
import { CountBadge } from "../ui/CountBadge";
import { ExternalLink } from "../ui/ExternalLink";
import { IconHeart, IconMenu, IconPotli, IconWhatsApp } from "../ui/icons";
import { PageLink } from "../ui/PageLink";
import { CollectionsMenu, MoreMenu } from "./CollectionsMenu";
import { headerVisibility } from "./header-events";
import { MENU_SHEET_ID } from "./MobileMenu";

// The site header (design 1.10 Shell). Sticky, in normal flow, its height from --header-h.
// - Laptop (76px): the wordmark; Collections ▾, Occasions, Looks, How it works, FAQ and Visit in
//   14px sentence case 28px apart, with How it works, FAQ and Visit folded into More ▾ below 1180px
//   (review finding 6); then Chat on WhatsApp, Saved and Bag.
// - Phone and tablet (60px): the wordmark, a WhatsApp button and Menu. It slides away while you
//   scroll down and comes back when you scroll up or reach the top. Calm mode keeps it in place.
// Its background is its own layer: transparent over the top of the home page, so the header reads
// as part of the hero, and noir at 96% with a hairline once you scroll 24px, and on other pages.

const SOLID_AFTER = 24;
const HIDE_STEP = 6;

function Wordmark() {
  return (
    <PageLink to="/" aria-label={fill(copy.shell.home, { brand: site.brand.name })} className="wordmark-link">
      <span className="wordmark gold-text">{site.wordmark}</span>
    </PageLink>
  );
}

function NavItem({ to, label, section }: { to: string; label: string; section?: boolean }) {
  const { pathname } = useLocation();
  const here = pathname === to;
  const within = section ? pathname.startsWith(to) : here;
  return (
    <PageLink to={to} aria-current={here ? "page" : undefined} className={cx("nav-link", within && "is-active")}>
      {label}
    </PageLink>
  );
}

export function Header() {
  const { pathname } = useLocation();
  const calm = useCalmMotion();
  const { count } = useBag();
  const saved = useSaved();
  const { openOverlay, isOpen } = useUi();
  const header = useRef<HTMLElement>(null);
  const home = pathname === "/";
  const [solid, setSolid] = useState(!home);
  const [hidden, setHidden] = useState(false);

  // The sticky filter bar follows the header (header-events.ts), starting in this same frame.
  useLayoutEffect(() => headerVisibility.set(hidden), [hidden]);
  const menuOpen = isOpen("menu");
  const chat = waUrl(site.contact.whatsapp, enquiryText(site.brand.name));
  const folded = [
    { to: "/how-it-works/", label: copy.nav.howItWorks },
    { to: "/faq/", label: copy.nav.faq },
    ...(site.studio.enabled ? [{ to: "/visit/", label: copy.nav.visit }] : []),
  ];

  useEffect(() => {
    let lastY = window.scrollY;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      setSolid(!home || y >= SOLID_AFTER);
      // Where the header sits in flow: under the notice. (A sticky element's offsetTop follows the
      // scroll, so it can't be used here.)
      const notice = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--notice-h")) || 0;
      const top = notice + (header.current?.offsetHeight ?? 0);
      const keep = calm || matchesNow(LAPTOP) || (header.current?.contains(document.activeElement) ?? false);
      if (keep || y <= top) setHidden(false);
      else if (y > lastY + HIDE_STEP) setHidden(true);
      else if (y < lastY - HIDE_STEP) setHidden(false);
      if (Math.abs(y - lastY) > HIDE_STEP || y <= top) lastY = y;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [home, calm]);

  return (
    <header ref={header} className="site-header" data-hidden={hidden || undefined} onFocus={() => setHidden(false)}>
      <div aria-hidden="true" className="site-header-bg" data-solid={solid || undefined} />
      <div className="wrap flex h-full items-center justify-between gap-s6">
        <Wordmark />

        <nav aria-label={copy.shell.mainNav} className="hidden flex-1 justify-center lg:flex">
          <ul className="flex items-center gap-[28px]">
            <li>
              <CollectionsMenu />
            </li>
            <li>
              <NavItem to="/occasions/" label={copy.nav.occasions} section />
            </li>
            <li>
              <NavItem to="/looks/" label={copy.nav.looks} section />
            </li>
            {folded.map((link) => (
              <li key={link.to} className="hidden wide:block">
                <NavItem to={link.to} label={link.label} />
              </li>
            ))}
            <li className="wide:hidden">
              <MoreMenu links={folded} />
            </li>
          </ul>
        </nav>

        <div className="hidden items-center gap-s1 lg:flex">
          <ExternalLink href={chat} aria-label={copy.shell.chatOnWhatsApp} className="header-action">
            <IconWhatsApp size={20} />
            <span>{copy.shell.chat}</span>
          </ExternalLink>
          <PageLink
            to="/saved/"
            aria-current={pathname === "/saved/" ? "page" : undefined}
            aria-label={plural(saved.count, ...copy.saved.buttonName)}
            className="header-icon"
          >
            <span className="relative">
              <IconHeart size={22} />
              <CountBadge count={saved.count} tone="ruby" className="absolute -right-2.5 -top-1.5" />
            </span>
          </PageLink>
          <PageLink
            to="/bag/"
            aria-current={pathname === "/bag/" ? "page" : undefined}
            aria-label={plural(count, ...copy.bag.buttonName)}
            data-bag-target=""
            className="header-icon"
          >
            <span className="relative">
              <IconPotli size={22} />
              <CountBadge count={count} className="absolute -right-2.5 -top-1.5" />
            </span>
          </PageLink>
        </div>

        <div className="-mr-s2 flex items-center lg:hidden">
          <ExternalLink href={chat} aria-label={copy.shell.chatOnWhatsApp} className="icon-btn icon-btn-dark">
            <IconWhatsApp size={22} />
          </ExternalLink>
          <button
            type="button"
            className="icon-btn icon-btn-dark"
            aria-label={copy.shell.menu}
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            aria-controls={menuOpen ? MENU_SHEET_ID : undefined}
            onClick={() => openOverlay({ name: "menu", kind: "base" })}
          >
            <IconMenu size={24} />
          </button>
        </div>
      </div>
    </header>
  );
}
