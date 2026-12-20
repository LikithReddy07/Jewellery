import { useEffect } from "react";
import { site, catalog } from "../../config/catalog";
import { copy, fill } from "../../lib/copy";
import { SIZES } from "../../lib/images";
import { LAPTOP, useMediaQuery } from "../../lib/useMediaQuery";
import { enquiryText, waUrl } from "../../lib/whatsapp";
import { useUi } from "../../state/ui-context";
import { Arch } from "../motifs/Arch";
import { buttonClass } from "../ui/button-styles";
import { ExternalLink } from "../ui/ExternalLink";
import { IconArrowRight, IconClock, IconClose, IconInstagram, IconPin, IconWhatsApp } from "../ui/icons";
import { PageLink } from "../ui/PageLink";
import { Picture } from "../ui/Picture";
import { Sheet } from "../ui/Sheet";

// The phone and tablet menu (design 1.10 Shell, 2.2): a full-screen noir sheet under a large arch.
// Every collection in a swipe row, then the rest of the site in heading size, then WhatsApp,
// Instagram, the hours and the areas. A base overlay: Esc and Back close it, focus returns to the
// Menu button, and its links replace the menu's history entry (PageLink inside an overlay).

export const MENU_SHEET_ID = "menu-sheet";

export function MobileMenu() {
  const { closeOverlay, isOpen } = useUi();
  const laptop = useMediaQuery(LAPTOP);
  const open = isOpen("menu");
  // Turning a tablet to a laptop-wide landscape leaves no Menu button; close the sheet with it.
  useEffect(() => {
    if (laptop && open) closeOverlay("menu");
  }, [laptop, open, closeOverlay]);
  const links = [
    { to: "/occasions/", label: copy.nav.occasions },
    { to: "/looks/", label: copy.nav.looks },
    { to: "/how-it-works/", label: copy.nav.howItWorks },
    { to: "/faq/", label: copy.nav.faq },
    ...(site.studio.enabled ? [{ to: "/visit/", label: copy.nav.visit }] : []),
    { to: "/saved/", label: copy.nav.saved },
  ];

  return (
    <Sheet name="menu" side="full" surface="noir" labelledBy={`${MENU_SHEET_ID}-title`}>
      <div id={MENU_SHEET_ID} data-surface="dark" className="relative flex min-h-0 flex-1 flex-col">
        {/* The doorway the menu sits in (.menu-arch): its kalasam crowns the top bar, the dome
            holds the Collections label, and the jambs stay clear of every line of text. */}
        <div aria-hidden="true" className="menu-arch">
          <Arch tone="gold" className="w-full" />
        </div>

        <div className="menu-topbar">
          <div className="wrap flex h-full items-center justify-between">
            <h2 id={`${MENU_SHEET_ID}-title`} className="t-label text-gold-ink">
              {copy.shell.menu}
            </h2>
            <button type="button" className="icon-btn icon-btn-dark -mr-s2" aria-label={copy.shell.closeMenu} onClick={() => closeOverlay("menu")}>
              <IconClose size={24} />
            </button>
          </div>
        </div>

        <div className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[calc(env(safe-area-inset-bottom)+32px)]">
          <section aria-labelledby="menu-collections" className="pt-s11 md:pt-s13">
            <h3 id="menu-collections" className="t-label text-center text-gold-ink">
              {copy.nav.collections}
            </h3>
            <ul className="menu-rail mt-s5">
              {catalog.collections.map((c) => (
                <li key={c.slug} className="w-[112px] shrink-0 snap-start md:w-[108px]">
                  <PageLink to={`/${c.path}`} className="group block">
                    <Picture photo={c.cover} sizes={SIZES.menuThumb} tone="dark" alt="" className="arch block aspect-[4/5] w-full" />
                    <span className="mt-s3 block text-[15px] font-semibold leading-snug text-ivory">{c.name}</span>
                  </PageLink>
                </li>
              ))}
              <li className="w-[112px] shrink-0 snap-start md:w-[108px]">
                <PageLink to="/collections/" className="group block">
                  <span className="arch relative flex aspect-[4/5] w-full items-center justify-center bg-noir-2">
                    <Arch finial={false} className="absolute inset-0 h-full w-full" />
                    <IconArrowRight size={22} className="relative mt-s6 text-gold-3" />
                  </span>
                  <span className="mt-s3 block text-[15px] font-semibold leading-snug text-gold-3">{copy.shell.allCollections}</span>
                </PageLink>
              </li>
            </ul>
          </section>

          <nav aria-label={copy.shell.mainNav} className="menu-col mt-s9">
            <ul className="border-t border-hairline">
              {links.map((link, i) => (
                <li key={link.to} className="border-b border-hairline">
                  <PageLink to={link.to} className="menu-link group">
                    <span className="t-label w-8 text-gold-ink/70" aria-hidden="true">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="t-heading flex-1 text-ivory">{link.label}</span>
                    <IconArrowRight size={20} className="text-gold-3 opacity-60 transition-transform duration-200 group-active:translate-x-1" />
                  </PageLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="menu-col mt-s9 space-y-s5">
            <ExternalLink href={waUrl(site.contact.whatsapp, enquiryText(site.brand.name))} className={buttonClass({ block: true })}>
              <span className="btn-label">
                <IconWhatsApp size={20} />
                {copy.shell.chatOnWhatsApp}
              </span>
            </ExternalLink>
            <ul className="t-small space-y-s3 text-cream-2">
              <li className="flex items-center gap-s3">
                <IconInstagram size={18} className="shrink-0 text-gold-ink" />
                {site.instagramUrl ? (
                  <ExternalLink href={site.instagramUrl} className="link-dark inline-flex min-h-[44px] items-center">
                    @{site.contact.instagram}
                  </ExternalLink>
                ) : (
                  <span>{copy.footer.instagramSoon}</span>
                )}
              </li>
              <li className="flex items-center gap-s3">
                <IconClock size={18} className="shrink-0 text-gold-ink" />
                <span>{site.service.hours}</span>
              </li>
              <li className="flex items-start gap-s3">
                <IconPin size={18} className="mt-0.5 shrink-0 text-gold-ink" />
                <span>{fill(copy.footer.areas, { city: site.service.city, areas: site.service.areas.join(", ") })}</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </Sheet>
  );
}
