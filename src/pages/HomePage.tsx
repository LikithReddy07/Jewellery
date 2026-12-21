import { catalog, site } from "../config/catalog";
import { LooksPattern } from "../components/catalogue/LookCard";
import { LampHero } from "../components/hero/LampHero";
import { FinalCta } from "../components/layout/FinalCta";
import { GoldMeter } from "../components/meter/GoldMeter";
import { ArchRow } from "../components/motifs/ArchRow";
import { Divider } from "../components/motifs/Divider";
import { Kolam } from "../components/motifs/Kolam";
import { OccasionPicker } from "../components/occasions/OccasionPicker";
import { Reviews } from "../components/reviews/Reviews";
import { CollectionRunway } from "../components/runway/CollectionRunway";
import { StepTimeline } from "../components/timeline/StepTimeline";
import { GoldText } from "../components/ui/GoldText";
import { IconArrowRight, IconChevronDown } from "../components/ui/icons";
import { PageLink } from "../components/ui/PageLink";
import { copy } from "../lib/copy";

// Home (design 1.10 Home), in order: the lamp hero; 01 What's the function?; the gold-vs-rent
// meter; 02 the collection runway; 03 complete looks; 04 how renting works; 05 reviews; the FAQ
// teaser; the final call to action. The meter, the FAQ teaser and the final CTA are interludes
// without numerals (1.1 rule 6). Noir, kumkum and ivory rooms alternate, each joined to the next by
// an ArchRow in the next room's colour.

const LOOKS_ON_HOME = 4;
const FAQ_ON_HOME = 4;

function MoreLink({ to, children, tone }: { to: string; children: string; tone: "light" | "dark" }) {
  return (
    <PageLink to={to} className={`${tone === "light" ? "link-light" : "link-dark"} t-small group inline-flex min-h-[44px] items-center gap-s2 font-semibold`}>
      {children}
      <IconArrowRight size={16} className="transition-transform duration-200 ease-out group-hover:translate-x-1" />
    </PageLink>
  );
}

function HomeLooks() {
  const looks = catalog.looks.slice(0, LOOKS_ON_HOME);
  if (looks.length === 0) return null;
  return (
    <section aria-labelledby="looks-title" data-surface="light" className="home-section surface-ivory relative">
      <div className="wrap home-section-pad">
        <div className="section-head">
          <span aria-hidden="true" className="numeral-outline section-numeral">
            03
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="looks-title" className="t-display text-ink">
              {copy.looks.title}
            </h2>
            <p className="t-lead mt-s4 max-w-[44ch] text-ink-2">{copy.looks.sub}</p>
          </div>
          <MoreLink to="/looks/" tone="light">
            {copy.looks.all}
          </MoreLink>
        </div>
        <LooksPattern looks={looks} className="mt-s9 lg:mt-s10" />
      </div>
      <ArchRow surface="kumkum" className="absolute inset-x-0 bottom-0" />
    </section>
  );
}

function HomeTimeline() {
  return (
    <section aria-labelledby="timeline-title" data-surface="dark" className="home-section surface-kumkum relative overflow-hidden">
      <Kolam size={320} className="pointer-events-none absolute -left-24 top-s10 opacity-[0.07] lg:-left-16" />
      <div className="wrap home-section-pad relative">
        <div className="section-head">
          <span aria-hidden="true" className="numeral-outline section-numeral">
            04
          </span>
          <h2 id="timeline-title" className="t-display min-w-0 flex-1">
            <GoldText>{copy.timeline.title}</GoldText>
          </h2>
        </div>
        <StepTimeline />
        <div className="mt-s9 lg:mt-s10">
          <MoreLink to="/how-it-works/" tone="dark">
            {copy.timeline.link}
          </MoreLink>
        </div>
      </div>
      <ArchRow surface="ivory" className="absolute inset-x-0 bottom-0" />
    </section>
  );
}

function FaqTeaser() {
  const items = site.faq.slice(0, FAQ_ON_HOME);
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="faq-title" data-surface="light" className="home-section surface-ivory relative">
      <div className="wrap home-faq">
        <Divider className="home-faq-divider" />
        <div className="home-faq-grid">
          <div>
            <h2 id="faq-title" className="t-title text-ink">
              {copy.faqTeaser.title}
            </h2>
            <div className="mt-s4">
              <MoreLink to="/faq/" tone="light">
                {copy.faqTeaser.all}
              </MoreLink>
            </div>
          </div>
          <div className="border-t border-ink/15">
            {items.map((item) => (
              <details key={item.q} className="faq-item group border-b border-ink/15">
                <summary className="faq-summary">
                  <span className="t-body font-semibold text-ink">{item.q}</span>
                  <IconChevronDown size={20} className="shrink-0 text-gold-1 transition-transform duration-200 group-open:rotate-180" />
                </summary>
                <div className="faq-answer">
                  {item.a.map((paragraph) => (
                    <p key={paragraph} className="t-body max-w-measure pb-s4 text-ink-2">
                      {paragraph}
                    </p>
                  ))}
                </div>
              </details>
            ))}
          </div>
        </div>
      </div>
      <ArchRow surface="noir" className="absolute inset-x-0 bottom-0" />
    </section>
  );
}

export default function HomePage() {
  return (
    <>
      <LampHero />
      <OccasionPicker />
      <GoldMeter />
      <CollectionRunway />
      <HomeLooks />
      <HomeTimeline />
      <Reviews />
      <FaqTeaser />
      <FinalCta />
    </>
  );
}
