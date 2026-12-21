import { site } from "../config/catalog";
import { PageTitle } from "../components/layout/PageTitle";
import { Kolam } from "../components/motifs/Kolam";
import { Mango } from "../components/motifs/Mango";
import { ExternalLink } from "../components/ui/ExternalLink";
import { IconChevronDown, IconWhatsApp } from "../components/ui/icons";
import { FAQ_GROUPS, FAQ_GROUP_LABELS } from "../config/vocab";
import { copy } from "../lib/copy";
import { enquiryText, waUrl } from "../lib/whatsapp";

// Questions (design 1.10 FAQ), on ivory. On laptops the title, a line and a WhatsApp link stay in
// view on the left (4 columns) while the four groups run on the right; phones stack them. Each
// group has a Bodoni title with a Mango bullet, and each item is a native <details> named for its
// group, so opening one closes the others in that group where the browser supports it. The answer
// fades and rises 6px as it opens (faq-in in index.css); <details> itself toggles at once.

export default function FaqPage() {
  const groups = FAQ_GROUPS.map((group) => ({ group, items: site.faq.filter((item) => item.group === group) })).filter((g) => g.items.length > 0);
  const chat = waUrl(site.contact.whatsapp, enquiryText(site.brand.name));
  return (
    <section data-surface="light" className="surface-ivory relative">
      {/* Clipped in its own layer: an overflow on the section would stop the intro sticking. On
          laptops it sits in the empty corner under the intro, clear of the answers. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <Kolam
          size={280}
          tone="ink"
          className="absolute -right-20 -top-12 opacity-[0.07] lg:-left-12 lg:bottom-s10 lg:right-auto lg:top-auto"
        />
      </div>
      <div className="wrap faq-page relative">
        <div className="faq-intro">
          <p className="t-label text-maroon-ink">{copy.nav.faq}</p>
          <PageTitle className="t-display mt-s4 text-ink">{copy.pages.faqTitle}</PageTitle>
          <p className="t-lead mt-s5 max-w-[30ch] text-ink-2">{copy.pages.faqSub}</p>
          <ExternalLink href={chat} className="link-light t-small mt-s5 inline-flex min-h-[44px] items-center gap-s2 font-semibold">
            <IconWhatsApp size={18} className="shrink-0" />
            {copy.pages.faqAsk}
          </ExternalLink>
        </div>
        <div className="faq-groups">
          {groups.map(({ group, items }) => (
            <section key={group} aria-labelledby={`faq-${group}`} className="faq-group">
              <h2 id={`faq-${group}`} className="t-heading flex items-center gap-s3 text-ink">
                <Mango size={22} tone="ink" className="shrink-0" />
                {FAQ_GROUP_LABELS[group]}
              </h2>
              <div className="mt-s4 border-t border-ink/15">
                {items.map((item) => (
                  <details key={item.q} name={`faq-${group}`} className="faq-item group border-b border-ink/15">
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
            </section>
          ))}
        </div>
      </div>
    </section>
  );
}
