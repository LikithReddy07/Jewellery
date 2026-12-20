import { site } from "../config/catalog";
import { PageTitle } from "../components/layout/PageTitle";
import { Arch } from "../components/motifs/Arch";
import { KasuCoin } from "../components/motifs/KasuCoin";
import { ButtonLink } from "../components/ui/Button";
import { buttonClass } from "../components/ui/button-styles";
import { ExternalLink } from "../components/ui/ExternalLink";
import { GoldText } from "../components/ui/GoldText";
import { IconWhatsApp } from "../components/ui/icons";
import { copy } from "../lib/copy";
import { enquiryText, waUrl } from "../lib/whatsapp";

// Unknown paths and unknown slugs (design 2.1, 1.10 404). The swinging coin and the polish arrive
// with the info pages.

export default function NotFoundPage() {
  return (
    <section data-surface="dark" className="surface-noir relative flex min-h-[calc(100svh-var(--notice-h)-var(--header-h))] items-center overflow-hidden">
      <div className="wrap grid w-full items-center gap-s10 py-s11 lg:grid-cols-12 lg:gap-s6">
        <div className="relative mx-auto w-[min(56vw,240px)] lg:order-2 lg:col-span-4 lg:col-start-9 lg:w-full lg:max-w-[300px]">
          <Arch className="w-full" />
          <span className="absolute inset-x-0 top-[38%] flex justify-center">
            <KasuCoin size={72} />
          </span>
        </div>
        <div className="lg:col-span-7">
          <PageTitle className="t-display max-w-[13em]">
            <GoldText>{copy.notFound.title}</GoldText>
          </PageTitle>
          <p className="t-lead mt-s6 max-w-measure text-cream-2">{copy.notFound.body}</p>
          <div className="mt-s9 flex flex-wrap gap-s3">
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
    </section>
  );
}
