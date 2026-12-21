import { useRef } from "react";
import { site } from "../config/catalog";
import { PageTitle } from "../components/layout/PageTitle";
import { Arch } from "../components/motifs/Arch";
import { KasuCoin } from "../components/motifs/KasuCoin";
import { GOLD_GRADIENT_ID } from "../components/motifs/tone";
import { ButtonLink } from "../components/ui/Button";
import { buttonClass } from "../components/ui/button-styles";
import { ExternalLink } from "../components/ui/ExternalLink";
import { GoldText } from "../components/ui/GoldText";
import { IconWhatsApp } from "../components/ui/icons";
import { copy } from "../lib/copy";
import { useOnScreen } from "../lib/useOnScreen";
import { enquiryText, waUrl } from "../lib/whatsapp";

// Unknown paths and unknown slugs (design 2.1, 1.10 404): an empty showcase. On noir, filling the
// first screen under the header, a large Arch outline with a kasu coin hanging from its apex on a
// gold thread, swinging ±6° over 4s (a CSS loop on transform; still in calm mode, paused while
// offscreen), with a soft lamp glow behind it. Then the title in gold display type, the line, and
// Go home, See collections and Chat on WhatsApp. Phones stack it, centred, the arch first.

/** The small ring that hangs the coin on its thread. */
function Bail() {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 12 12" className="nf-bail" fill="none">
      <circle cx="6" cy="6" r="4.25" stroke={`url(#${GOLD_GRADIENT_ID})`} strokeWidth={1} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export default function NotFoundPage() {
  const ref = useRef<HTMLElement>(null);
  const visible = useOnScreen(ref);
  return (
    <section ref={ref} data-surface="dark" className="surface-noir not-found" data-paused={!visible || undefined}>
      <div>
        <div className="wrap not-found-grid">
          <div aria-hidden="true" className="nf-shrine">
            <span className="nf-glow" />
            <Arch className="nf-arch" />
            <span className="nf-pendulum">
              <span className="nf-swing">
                <span className="nf-thread" />
                <Bail />
                <KasuCoin size={96} className="nf-coin" />
              </span>
            </span>
          </div>
          <div className="nf-copy">
            <p className="t-label text-gold-ink">{copy.notFound.kicker}</p>
            <PageTitle className="t-display nf-title mt-s4 lg:mt-s5">
              <GoldText>{copy.notFound.title}</GoldText>
            </PageTitle>
            <p className="t-lead nf-body mt-s4 text-cream-2 lg:mt-s5">{copy.notFound.body}</p>
            <div className="nf-actions">
              <ButtonLink to="/">{copy.actions.goHome}</ButtonLink>
              <ButtonLink to="/collections/" variant="secondary">
                {copy.actions.seeCollections}
              </ButtonLink>
              <ExternalLink href={waUrl(site.contact.whatsapp, enquiryText(site.brand.name))} className={buttonClass({ variant: "secondary" })}>
                <span className="btn-label">
                  <IconWhatsApp size={20} />
                  {copy.finalCta.whatsapp}
                </span>
              </ExternalLink>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
