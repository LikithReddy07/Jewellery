import { catalog, site } from "../../config/catalog";
import { copy, fill } from "../../lib/copy";
import { enquiryText, waUrl } from "../../lib/whatsapp";
import { Kolam } from "../motifs/Kolam";
import { TempleBorder } from "../motifs/TempleBorder";
import { buttonClass } from "../ui/button-styles";
import { ExternalLink } from "../ui/ExternalLink";
import { IconClock, IconInstagram, IconPin, IconWhatsApp } from "../ui/icons";
import { PageLink } from "../ui/PageLink";

// The footer (design 1.10 Shell, 2.2), on noir under a temple border. Laptop: Brand, Shop (every
// collection, then Occasions and Looks), Help and Contact in four columns. Tablet: two by two.
// Phone: stacked, with the WhatsApp button full width. It repeats every route, so nothing depends
// on the header. Its bottom padding clears the phone BottomStack (review finding 4, .site-footer).

function FooterLink({ to, children }: { to: string; children: string }) {
  return (
    <li>
      <PageLink to={to} className="footer-link">
        {children}
      </PageLink>
    </li>
  );
}

export function Footer() {
  const chat = waUrl(site.contact.whatsapp, enquiryText(site.brand.name));
  return (
    <footer data-surface="dark" className="site-footer surface-noir relative overflow-hidden">
      <TempleBorder className="opacity-80" />
      {/* Mostly past the right edge, so it sits behind the margin rather than under the text. */}
      <Kolam size={300} className="pointer-events-none absolute -right-[190px] top-1/2 -translate-y-1/2 opacity-[0.08] lg:-right-[150px]" />

      <div className="wrap relative pt-s10 lg:pt-s12">
        <div className="grid gap-y-s9 md:grid-cols-2 md:gap-x-s8 lg:grid-cols-12 lg:gap-x-s6">
          <div className="lg:col-span-4">
            <p className="wordmark wordmark-lg gold-text">{site.wordmark}</p>
            <p className="t-lead mt-s5 max-w-[24ch] text-cream-2">{site.brand.tagline}</p>
            {site.showDemoNotice && <p className="t-small mt-s5 max-w-[34ch] text-cream-3">{copy.demoNotice}</p>}
          </div>

          <nav aria-label={copy.footer.shop} className="lg:col-span-3">
            <h2 className="t-label text-gold-ink">{copy.footer.shop}</h2>
            <ul className="mt-s4">
              {catalog.collections.map((c) => (
                <FooterLink key={c.slug} to={`/${c.path}`}>
                  {c.name}
                </FooterLink>
              ))}
              <FooterLink to="/occasions/">{copy.nav.occasions}</FooterLink>
              <FooterLink to="/looks/">{copy.nav.looks}</FooterLink>
            </ul>
          </nav>

          <nav aria-label={copy.footer.help} className="lg:col-span-2">
            <h2 className="t-label text-gold-ink">{copy.footer.help}</h2>
            <ul className="mt-s4">
              <FooterLink to="/how-it-works/">{copy.nav.howItWorks}</FooterLink>
              <FooterLink to="/faq/">{copy.nav.faq}</FooterLink>
              {site.studio.enabled && <FooterLink to="/visit/">{copy.nav.visit}</FooterLink>}
              <FooterLink to="/saved/">{copy.nav.saved}</FooterLink>
              <FooterLink to="/bag/">{copy.nav.bag}</FooterLink>
            </ul>
          </nav>

          <div className="lg:col-span-3">
            <h2 className="t-label text-gold-ink">{copy.footer.contact}</h2>
            <ExternalLink href={chat} className={buttonClass({ className: "mt-s5 w-full md:w-auto" })}>
              <span className="btn-label">
                <IconWhatsApp size={20} />
                {copy.shell.chatOnWhatsApp}
              </span>
            </ExternalLink>
            <ul className="t-small mt-s6 space-y-s4 text-cream-2">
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
              <li className="flex items-start gap-s3">
                <IconPin size={18} className="mt-0.5 shrink-0 text-gold-ink" />
                <span>{fill(copy.footer.areas, { city: site.service.city, areas: site.service.areas.join(", ") })}</span>
              </li>
              <li className="flex items-start gap-s3">
                <IconClock size={18} className="mt-0.5 shrink-0 text-gold-ink" />
                <span>{site.service.hours}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="t-small mt-s10 flex flex-col gap-s2 border-t border-hairline pt-s6 text-cream-3 lg:mt-s12 lg:flex-row lg:items-center lg:justify-between">
          <p>{fill(copy.footer.copyright, { brand: site.brand.name })}</p>
          <p>{copy.footer.credits}</p>
        </div>
      </div>
    </footer>
  );
}
