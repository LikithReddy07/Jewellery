import { site } from "../config/catalog";
import { HeaderBand } from "../components/layout/HeaderBand";
import { buttonClass } from "../components/ui/button-styles";
import { ExternalLink } from "../components/ui/ExternalLink";
import { IconArrowUpRight, IconWhatsApp } from "../components/ui/icons";
import { copy } from "../lib/copy";
import { trialVisitText, waUrl } from "../lib/whatsapp";

// The studio (design 1.10 Visit), routed only while studio.enabled. Its details from
// content/site.json; the arch photo header arrives with the info pages.

export default function VisitPage() {
  const { studio } = site;
  return (
    <>
      <HeaderBand kicker={studio.name} title={copy.pages.visitTitle} sub={studio.note} />
      <section data-surface="light" className="surface-ivory">
        <div className="wrap py-s11 lg:py-s13">
          <div className="max-w-[560px] rounded-sheet bg-sandal p-s7 shadow-ivory">
            {studio.name && <h2 className="t-heading text-ink">{studio.name}</h2>}
            {studio.address && <p className="t-body mt-s3 text-ink-2">{studio.address}</p>}
            {studio.hours && <p className="t-body mt-s1 text-ink-2">{studio.hours}</p>}
            <div className="mt-s7 flex flex-wrap gap-s3">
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
      </section>
    </>
  );
}
