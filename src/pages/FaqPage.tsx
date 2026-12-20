import { site } from "../config/catalog";
import { PageTitle } from "../components/layout/PageTitle";
import { IconChevronDown } from "../components/ui/icons";
import { FAQ_GROUPS, FAQ_GROUP_LABELS } from "../config/vocab";
import { copy } from "../lib/copy";

// Questions (design 1.10 FAQ): every answer from content/site.json in its group, as native
// <details>. The answer motion and the exclusive accordion arrive with the info pages.

export default function FaqPage() {
  return (
    <section data-surface="light" className="surface-ivory">
      <div className="wrap pb-s12 pt-s10 lg:pb-s13 lg:pt-s12">
        <PageTitle className="t-title text-ink">{copy.pages.faqTitle}</PageTitle>
        <div className="mt-s10 grid gap-s10 lg:grid-cols-2 lg:gap-x-s10">
          {FAQ_GROUPS.map((group) => {
            const items = site.faq.filter((item) => item.group === group);
            if (items.length === 0) return null;
            return (
              <section key={group} aria-labelledby={`faq-${group}`}>
                <h2 id={`faq-${group}`} className="t-heading text-ink">
                  {FAQ_GROUP_LABELS[group]}
                </h2>
                <div className="mt-s4 border-t border-ink/15">
                  {items.map((item) => (
                    <details key={item.q} className="faq-item group border-b border-ink/15">
                      <summary className="faq-summary">
                        <span className="t-body font-semibold text-ink">{item.q}</span>
                        <IconChevronDown size={20} className="shrink-0 text-gold-1 transition-transform duration-200 group-open:rotate-180" />
                      </summary>
                      {item.a.map((paragraph) => (
                        <p key={paragraph} className="t-body max-w-measure pb-s4 text-ink-2">
                          {paragraph}
                        </p>
                      ))}
                    </details>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </section>
  );
}
