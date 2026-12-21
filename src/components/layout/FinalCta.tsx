import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { site } from "../../config/catalog";
import { copy } from "../../lib/copy";
import { enquiryText, waUrl } from "../../lib/whatsapp";
import { useUi } from "../../state/ui-context";
import { Magnetic, MagneticLabel } from "../cursor/Magnetic";
import { archInsetPath, archOpenPath, kalasamPath } from "../motifs/paths";
import { GOLD_GRADIENT_ID } from "../motifs/tone";
import { Button } from "../ui/Button";
import { buttonClass } from "../ui/button-styles";
import { ExternalLink } from "../ui/ExternalLink";
import { GoldText } from "../ui/GoldText";
import { IconPotli, IconWhatsApp } from "../ui/icons";

// The final call to action (design 1.10 Home §9; How it works ends with it too): a large doorway
// frames the title, the body, a WhatsApp enquiry and Open your bag, on noir.

/**
 * The doorway around the final call to action: two gold lines and a kalasam, drawn to the box it
 * frames (measured), so the dome stays a true semicircle however tall the copy makes it.
 */
function DoorFrame({ box }: { box: RefObject<HTMLDivElement | null> }) {
  const [ratio, setRatio] = useState(1.1);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const measure = () => {
      if (el.offsetWidth > 0) setRatio(el.offsetHeight / el.offsetWidth);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [box]);
  const h = 100 * ratio;
  const line = { stroke: `url(#${GOLD_GRADIENT_ID})`, vectorEffect: "non-scaling-stroke" } as const;
  return (
    <svg aria-hidden="true" focusable="false" viewBox={`0 0 100 ${h}`} className="final-cta-arch" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={archOpenPath(100, h)} {...line} strokeWidth={1.25} />
      <path d={archInsetPath(100, h, 1.6)} {...line} strokeWidth={0.9} strokeOpacity={0.6} />
      <path d={kalasamPath(9)} transform="translate(50 -9)" {...line} strokeWidth={1.1} />
    </svg>
  );
}

export function FinalCta() {
  const { openBag } = useUi();
  const door = useRef<HTMLDivElement>(null);
  const chat = waUrl(site.contact.whatsapp, enquiryText(site.brand.name));
  return (
    <section aria-labelledby="cta-title" data-surface="dark" className="final-cta surface-noir">
      <div className="wrap final-cta-wrap">
        <div ref={door} className="final-cta-door">
          <DoorFrame box={door} />
          <div className="final-cta-body">
            <h2 id="cta-title" className="t-display">
              <GoldText>{copy.finalCta.title}</GoldText>
            </h2>
            <p className="t-lead mx-auto mt-s5 max-w-[30ch] text-cream-2">{copy.finalCta.body}</p>
            <div className="final-cta-actions">
              <Magnetic className="final-cta-primary">
                <ExternalLink href={chat} className={buttonClass({ className: "w-full sm:w-auto" })}>
                  <span className="btn-label">
                    <MagneticLabel>
                      <IconWhatsApp size={20} />
                      {copy.finalCta.whatsapp}
                    </MagneticLabel>
                  </span>
                </ExternalLink>
              </Magnetic>
              <Button variant="secondary" icon={<IconPotli size={20} />} className="w-full sm:w-auto" onClick={() => openBag()}>
                {copy.finalCta.bag}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
