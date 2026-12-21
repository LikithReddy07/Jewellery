import { site } from "../config/catalog";
import { HeaderBand } from "../components/layout/HeaderBand";
import { Divider } from "../components/motifs/Divider";
import { buttonClass } from "../components/ui/button-styles";
import { ExternalLink } from "../components/ui/ExternalLink";
import { IconArrowUpRight, IconClock, IconPin, IconWhatsApp } from "../components/ui/icons";
import { copy } from "../lib/copy";
import { SIZES } from "../lib/images";
import { trialVisitText, waUrl } from "../lib/whatsapp";

// The studio (design 1.10 Visit), routed only while studio.enabled (prefetch.ts, meta.ts). A noir
// header with an arch photo (the hero photo, the brand's one site-wide picture; the route file
// preloads it with SIZES.headerCover, design 5.5), then an invitation-style card on ivory with the
// studio's name, address and hours, "Book a trial visit" on WhatsApp and "Open in Maps".

export default function VisitPage() {
  const { studio } = site;
  return (
    <>
      <HeaderBand
        kicker={site.service.city}
        title={copy.pages.visitTitle}
        sub={studio.note}
        photo={{ photo: site.home.heroPhoto, sizes: SIZES.headerCover }}
      />
      <section data-surface="light" className="surface-ivory">
        <div className="wrap py-s11 lg:py-s13">
          <div className="visit-card-box">
            <div className="visit-card">
              <span aria-hidden="true" className="visit-card-ground" />
              <span aria-hidden="true" className="visit-card-door" />
              {studio.name && <h2 className="t-title text-ink">{studio.name}</h2>}
              <Divider className="mx-auto mt-s5 w-[160px]" />
              <dl className="visit-details">
                {studio.address && (
                  <div>
                    <dt className="t-label flex items-center justify-center gap-s2 text-maroon-ink">
                      <IconPin size={16} />
                      {copy.pages.visitAddress}
                    </dt>
                    <dd className="t-body mt-s2 text-ink">{studio.address}</dd>
                  </div>
                )}
                {studio.hours && (
                  <div>
                    <dt className="t-label flex items-center justify-center gap-s2 text-maroon-ink">
                      <IconClock size={16} />
                      {copy.pages.visitHours}
                    </dt>
                    <dd className="t-body mt-s2 text-ink">{studio.hours}</dd>
                  </div>
                )}
              </dl>
              <div className="visit-actions">
                <ExternalLink href={waUrl(site.contact.whatsapp, trialVisitText(site.brand.name))} className={buttonClass({ surface: "light" })}>
                  <span className="btn-label">
                    <IconWhatsApp size={20} />
                    {copy.pages.trialVisit}
                  </span>
                </ExternalLink>
                {studio.mapsUrl && (
                  <ExternalLink href={studio.mapsUrl} className={buttonClass({ variant: "secondary", surface: "light" })}>
                    <span className="btn-label">
                      {copy.pages.openInMaps}
                      <IconArrowUpRight size={18} />
                    </span>
                  </ExternalLink>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
