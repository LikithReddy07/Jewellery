import { occasionBySlug } from "../../config/catalog";
import type { SiteContent } from "../../config/content.types";
import { cx } from "../../lib/cx";
import { Mango } from "../motifs/Mango";
import { TempleBorder } from "../motifs/TempleBorder";

// A review as a "function card" (design 1.10 Home §7), styled like the invitation for the event it
// came from: an arch-top sandal card with an inner doorway line 10px in and a temple border across
// its base. At the top, the event and the area in one small-caps line ("HALF-SAREE · BASAVANAGUDI"),
// a mango divider, the quote in display italic and the name under it. The card is its own
// inline-size container, so its arch is a true semicircle at any height (radius 50cqi).

type Review = SiteContent["reviews"][number];

export function FunctionCard({ review, className }: { review: Review; className?: string }) {
  const occasion = occasionBySlug(review.occasion);
  return (
    <figure className={cx("function-card", className)} data-surface="light">
      <span aria-hidden="true" className="function-card-ground" />
      <span aria-hidden="true" className="function-card-door" />
      <TempleBorder tone="ink" className="function-card-border" />
      <p className="function-card-event t-label">{occasion ? `${occasion.name} · ${review.area}` : review.area}</p>
      <Mango size={22} tone="ink" className="function-card-mango" />
      <blockquote className="function-card-quote">{review.quote}</blockquote>
      <figcaption className="function-card-name">{review.name}</figcaption>
    </figure>
  );
}
