import { site } from "../config/catalog";
import { HeaderBand } from "../components/layout/HeaderBand";
import { Mango } from "../components/motifs/Mango";
import { copy, fill } from "../lib/copy";

// How renting works (design 1.10). The five steps and every policy from content/site.json. Each
// policy section's id is its policy id, so /how-it-works/#deposit lands on the deposit section
// from the piece page (review finding 11). The scroll-linked timeline arrives with the info pages.

export default function HowItWorksPage() {
  return (
    <>
      <HeaderBand surface="kumkum" kicker={copy.nav.howItWorks} title={copy.timeline.title} />
      <section data-surface="light" className="surface-ivory">
        <div className="wrap py-s11 lg:py-s13">
          <ol className="grid gap-s8 md:grid-cols-2 lg:grid-cols-5 lg:gap-s6">
            {copy.timeline.steps.map((step, i) => (
              <li key={step.title}>
                <span aria-hidden="true" className="numeral-outline numeral-outline-sm">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h2 className="t-heading mt-s3 text-ink">{step.title}</h2>
                <p className="t-body mt-s2 text-ink-2">{fill(step.body, { advance: site.booking.advancePercent })}</p>
              </li>
            ))}
          </ol>

          <div className="mt-s12 grid gap-s9 border-t border-ink/15 pt-s10 lg:grid-cols-2 lg:gap-x-s10">
            {site.policies.map((policy) => (
              <section key={policy.id} id={policy.id} aria-labelledby={`policy-${policy.id}`}>
                <h2 id={`policy-${policy.id}`} className="t-heading flex items-center gap-s3 text-ink">
                  <Mango size={20} tone="ink" />
                  {policy.title}
                </h2>
                {policy.body.map((paragraph) => (
                  <p key={paragraph} className="t-body mt-s3 max-w-measure text-ink-2">
                    {paragraph}
                  </p>
                ))}
              </section>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
