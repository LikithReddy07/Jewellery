import { useEffect, useState, type MouseEvent } from "react";
import { site } from "../config/catalog";
import { FinalCta } from "../components/layout/FinalCta";
import { PageTitle } from "../components/layout/PageTitle";
import { ArchRow } from "../components/motifs/ArchRow";
import { Kolam } from "../components/motifs/Kolam";
import { Mango } from "../components/motifs/Mango";
import { TempleBorder } from "../components/motifs/TempleBorder";
import { StepTimeline } from "../components/timeline/StepTimeline";
import { GoldText } from "../components/ui/GoldText";
import { copy, fill } from "../lib/copy";
import { useCalmMotion } from "../lib/motion";
import { plainClick } from "../lib/plain-click";

// How renting works (design 1.10 How it works). Three rooms:
// 1. Kumkum, the ceremony: the title, then the full StepTimeline, whose gold line follows the scroll
//    (7.2 "Timeline extras").
// 2. Ivory, the counter: every policy from content/site.json. On laptops a sticky index of the
//    titles sits on the left (4 columns) and marks the one being read; the bodies run on the right
//    (8 columns), each under a Mango bullet title. Phones stack them. Each policy's section id is
//    its policy id, so /how-it-works/#deposit lands on the deposit section from the piece page
//    (review finding 11; ScrollManager resolves the hash once the page's title has mounted).
// 3. Noir: the final call to action.

/** How far past a section's anchor line (its scroll-margin-top) its top may sit and still count as read. */
const SPY_SLACK = 8;

function Policies() {
  const calm = useCalmMotion();
  const { policies } = site;
  const [current, setCurrent] = useState<string | null>(policies[0]?.id ?? null);

  // The policy being read is the last one whose top has reached the line a jump lands it on
  // (scroll-margin-top under the header), so the index always agrees with where its links go,
  // even for a policy too short to fill the screen. Measured once per frame while scrolling.
  useEffect(() => {
    const sections = policies.map((p) => document.getElementById(p.id)).filter((el): el is HTMLElement => el !== null);
    const first = sections[0];
    if (!first) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = (parseFloat(getComputedStyle(first).scrollMarginTop) || 0) + SPY_SLACK;
      let id = first.id;
      for (const el of sections) if (el.getBoundingClientRect().top <= line) id = el.id;
      setCurrent(id);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [policies]);

  /** An index link scrolls to its policy (smoothly unless calm) and moves focus to its title. */
  const jump = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    const target = document.getElementById(id);
    if (!target || !plainClick(e)) return;
    e.preventDefault();
    const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - margin, behavior: calm ? "auto" : "smooth" });
    target.querySelector<HTMLElement>("h3")?.focus({ preventScroll: true });
    // Same URL as the native anchor would give, keeping the router's own history state.
    window.history.replaceState(window.history.state, "", `#${id}`);
    setCurrent(id);
  };

  return (
    <section aria-labelledby="policies-title" data-surface="light" className="surface-ivory relative">
      <div className="wrap policies">
        <div className="policies-side">
          <h2 id="policies-title" className="t-title text-ink">
            {copy.pages.policiesTitle}
          </h2>
          <p className="t-body mt-s3 max-w-[32ch] text-ink-2">{copy.pages.policiesSub}</p>
          <TempleBorder tone="ink" className="mt-s6 w-[160px]" />
          <nav aria-label={copy.pages.policiesNav} className="policies-index">
            <ol>
              {policies.map((policy) => (
                <li key={policy.id}>
                  <a
                    href={`#${policy.id}`}
                    className="policies-link"
                    aria-current={current === policy.id ? "location" : undefined}
                    onClick={(e) => jump(e, policy.id)}
                  >
                    <Mango size={16} tone="ink" className="policies-link-mark" />
                    {policy.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </div>
        <div className="policies-body">
          {policies.map((policy) => (
            <section key={policy.id} id={policy.id} aria-labelledby={`policy-${policy.id}`} className="policy">
              <h3 id={`policy-${policy.id}`} tabIndex={-1} className="t-heading flex items-center gap-s3 text-ink">
                <Mango size={22} tone="ink" className="shrink-0" />
                {policy.title}
              </h3>
              {policy.body.map((paragraph) => (
                <p key={paragraph} className="t-body mt-s3 max-w-measure text-ink-2">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </div>
      </div>
      <ArchRow surface="noir" className="absolute inset-x-0 bottom-0" />
    </section>
  );
}

export default function HowItWorksPage() {
  const kicker = fill(copy.pages.howItWorksKicker, { n: copy.timeline.steps.length, days: site.booking.rentalDays });
  return (
    <>
      <section data-surface="dark" className="surface-kumkum relative overflow-hidden">
        <Kolam size={360} className="pointer-events-none absolute -right-24 top-s8 opacity-[0.07] lg:right-[4%] lg:top-s10" />
        <div className="wrap how-page">
          <div className="how-head">
            <p className="t-label text-gold-ink">{kicker}</p>
            <PageTitle className="t-display mt-s5">
              <GoldText>{copy.timeline.title}</GoldText>
            </PageTitle>
            <p className="t-lead how-sub mt-s6 text-cream-2">{copy.pages.howItWorksSub}</p>
          </div>
          <StepTimeline variant="full" />
        </div>
        <ArchRow surface="ivory" className="absolute inset-x-0 bottom-0" />
      </section>
      <Policies />
      <FinalCta />
    </>
  );
}
