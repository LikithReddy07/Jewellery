import { useCallback, useEffect, useId, useRef, useState, type FocusEvent, type PointerEvent } from "react";
import { useLocation } from "react-router";
import { catalog, collectionStats } from "../../config/catalog";
import { copy, plural } from "../../lib/copy";
import { cx } from "../../lib/cx";
import { SIZES } from "../../lib/images";
import { FINE, matchesNow } from "../../lib/useMediaQuery";
import { Arch } from "../motifs/Arch";
import { IconArrowRight, IconChevronDown } from "../ui/icons";
import { PageLink } from "../ui/PageLink";
import { Picture } from "../ui/Picture";

// The laptop header's two disclosures (design 1.10 Shell, 10.2): Collections ▾, a full-width noir-2
// panel of arch thumbnails, and More ▾, which holds How it works, FAQ and Visit between 1024 and
// 1179px (review finding 6). Non-modal: a button with aria-expanded and aria-controls. They open on
// click, or after 120ms of hover on a fine pointer, and close 200ms after the pointer leaves, on
// Esc (focus returns to the button), when focus leaves, on a click outside and on navigation.

const OPEN_DELAY = 120;
const CLOSE_DELAY = 200;

function useHoverDisclosure() {
  const [open, setOpen] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const region = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const { pathname } = useLocation();

  const later = useCallback((next: boolean, ms: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOpen(next), ms);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    window.clearTimeout(timer.current);
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      e.preventDefault();
      const hadFocus = region.current?.contains(document.activeElement) ?? false;
      setOpen(false);
      if (hadFocus) button.current?.focus();
    };
    const onPointerDown = (e: globalThis.PointerEvent) => {
      if (region.current && e.target instanceof Node && !region.current.contains(e.target)) setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  const hover = (e: PointerEvent) => e.pointerType === "mouse" && matchesNow(FINE);
  return {
    open,
    region,
    button,
    onPointerEnter: (e: PointerEvent) => {
      if (hover(e)) later(true, OPEN_DELAY);
    },
    onPointerLeave: (e: PointerEvent) => {
      if (hover(e)) later(false, CLOSE_DELAY);
    },
    onBlur: (e: FocusEvent) => {
      if (!(e.relatedTarget instanceof Node) || !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
    },
    toggle: () => {
      window.clearTimeout(timer.current);
      setOpen((o) => !o);
    },
  };
}

/** Up to two rows of six: with 12 or more collections, the first 11 and "All collections →" (design 1.10). */
const MENU_CELLS = 12;

export function CollectionsMenu() {
  const id = `collections-${useId().replace(/:/g, "")}`;
  const menu = useHoverDisclosure();
  // The thumbnails mount on the first approach, so pages that never open the menu never load them.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (menu.open) setReady(true);
  }, [menu.open]);
  const shown = catalog.collections.length >= MENU_CELLS ? catalog.collections.slice(0, MENU_CELLS - 1) : catalog.collections;

  return (
    <div
      ref={menu.region}
      onPointerEnter={(e) => {
        setReady(true);
        menu.onPointerEnter(e);
      }}
      onPointerLeave={menu.onPointerLeave}
      onBlur={menu.onBlur}
    >
      <button ref={menu.button} type="button" className={cx("nav-link", menu.open && "is-open")} aria-expanded={menu.open} aria-controls={id} onClick={menu.toggle}>
        {copy.nav.collections}
        <IconChevronDown size={16} className="nav-chevron" />
      </button>
      <div id={id} className="menu-panel" data-open={menu.open || undefined} data-surface="dark">
        <div className="wrap py-s8">
          {ready && (
            <ul className="grid grid-cols-6 gap-x-s6 gap-y-s7">
              {shown.map((c) => (
                <li key={c.slug}>
                  <PageLink to={`/${c.path}`} className="menu-cell group">
                    <Picture photo={c.cover} sizes={SIZES.menuThumb} tone="dark" alt="" className="arch h-[120px] w-[96px]" />
                    <span className="mt-s3 block text-[15px] font-semibold leading-snug text-ivory transition-colors group-hover:text-gold-3">{c.name}</span>
                    <span className="t-small mt-s1 block text-cream-2">{collectionStats(c)}</span>
                  </PageLink>
                </li>
              ))}
              <li>
                <PageLink to="/collections/" className="menu-cell group">
                  <span className="relative flex h-[120px] w-[96px] items-center justify-center">
                    <Arch size={96} finial={false} className="absolute inset-x-0 bottom-0" />
                    <IconArrowRight size={22} className="relative mt-s6 text-gold-3 transition-transform duration-200 group-hover:translate-x-1" />
                  </span>
                  <span className="mt-s3 block text-[15px] font-semibold leading-snug text-gold-3">{copy.shell.allCollections} →</span>
                  <span className="t-small mt-s1 block text-cream-2">{plural(catalog.collections.length, ...copy.collections.count)}</span>
                </PageLink>
              </li>
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

/** How it works, FAQ and Visit, folded away while the laptop header is narrower than 1180px. */
export function MoreMenu({ links, className }: { links: Array<{ to: string; label: string }>; className?: string }) {
  const id = `more-${useId().replace(/:/g, "")}`;
  const menu = useHoverDisclosure();
  const { pathname } = useLocation();
  return (
    <div ref={menu.region} onPointerEnter={menu.onPointerEnter} onPointerLeave={menu.onPointerLeave} onBlur={menu.onBlur} className={cx("relative", className)}>
      <button ref={menu.button} type="button" className={cx("nav-link", menu.open && "is-open")} aria-expanded={menu.open} aria-controls={id} onClick={menu.toggle}>
        {copy.shell.more}
        <IconChevronDown size={16} className="nav-chevron" />
      </button>
      <div id={id} className="more-panel" data-open={menu.open || undefined} data-surface="dark">
        <ul className="py-s2">
          {links.map((link) => (
            <li key={link.to}>
              <PageLink to={link.to} aria-current={pathname === link.to ? "page" : undefined} className="more-link">
                {link.label}
              </PageLink>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
