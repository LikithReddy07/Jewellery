import type { Look, LookOffer } from "../../config/content.types";
import { catalog, occasionBySlug, pieceByCode } from "../../config/catalog";
import { copy, fill, plural } from "../../lib/copy";
import { cx } from "../../lib/cx";
import { SIZES } from "../../lib/images";
import { lookOffer, offerHeadline } from "../../lib/looks";
import { groupINR } from "../../lib/money";
import { PageLink } from "../ui/PageLink";
import { Picture } from "../ui/Picture";
import { PieceCoins } from "./PieceCoins";

// Look cards in the looks pattern (design 1.10 Home §5, Looks index, Occasion): a sandal card with
// the arch cover, the occasion, the name, the pieces as coins and the price line from lookOffer()
// (6.10), the one function every look surface uses. The name is the card's link, stretched over
// the card.
// - tall: the group's first look, 7 columns and two rows on laptops, the cover centred over the text;
// - stacked: the next two, 5 columns, the cover beside the text;
// - wide: the fourth, the full row, with the story;
// - solo: a group with only one look, the full row from tablets up, so no column stands empty.
// Below 1024px every card stacks its cover over its text (solo keeps the row from 768px).

export type LookCardVariant = "tall" | "stacked" | "wide" | "solo";

const VARIANT: Record<LookCardVariant, string> = {
  tall: "look-card-tall",
  stacked: "look-card-stacked",
  wide: "look-card-wide",
  solo: "look-card-solo",
};

/**
 * The price line (6.10). On ivory and sandal the saving is emerald text (5.67:1 on sandal); on dark
 * grounds it is an emerald pill with ivory text (review finding 7). An incomplete look shows how
 * many pieces are free, with no set price and no total.
 */
export function LookPriceLine({ look, offer, tone = "light", className }: { look: Look; offer: LookOffer; tone?: "light" | "dark"; className?: string }) {
  const dark = tone === "dark";
  const headline = offerHeadline(look, offer);
  if (offer.kind === "partial" || offer.kind === "out") {
    return <p className={cx("t-small", dark ? "text-cream-2" : "text-ink-2", className)}>{headline}</p>;
  }
  return (
    <div className={cx("look-price flex flex-wrap items-center gap-x-s3 gap-y-s2", className)}>
      <p className={cx("t-price", dark ? "text-ivory" : "text-ink")}>
        {headline}
        {offer.kind === "set" && <span className={cx("font-medium", dark ? "text-cream-2" : "text-ink-2")}> · {plural(look.pieces.length, ...copy.pieces.count)}</span>}
      </p>
      {offer.kind === "set" && offer.saving > 0 && (
        <p className={dark ? "saving-pill" : "t-small font-semibold text-emerald"}>{fill(copy.look.saving, { saving: groupINR(offer.saving) })}</p>
      )}
    </div>
  );
}

export function LookCard({ look, variant, className }: { look: Look; variant: LookCardVariant; className?: string }) {
  const offer = lookOffer(look, catalog);
  const occasion = occasionBySlug(look.occasion);
  const pieces = look.pieces.flatMap((code) => pieceByCode(code) ?? []);
  const large = variant !== "stacked";
  return (
    <div className={cx("look-card group", VARIANT[variant], className)} data-surface="light" data-cursor="view">
      <div className="look-card-cover">
        <Picture photo={look.cover} sizes={SIZES.lookCard} className="arch block aspect-[4/5] w-full" />
      </div>
      <div className="look-card-body">
        {occasion && <p className="t-label text-maroon-ink">{occasion.name}</p>}
        <PageLink to={`/${look.path}`} className="look-card-link">
          <span className={cx("mt-s3 block text-balance text-ink", large ? "t-heading lg:t-title" : "t-heading")}>{look.name}</span>
        </PageLink>
        {(variant === "wide" || variant === "solo") && <p className="t-body mt-s4 hidden max-w-[52ch] text-ink-2 md:block">{look.story}</p>}
        <PieceCoins pieces={pieces} className="mt-s5" />
        <LookPriceLine look={look} offer={offer} className="mt-s5" />
      </div>
    </div>
  );
}

/** Looks in groups of four (design 1.10 Home §5, Looks index): tall, two stacked, then wide; a short last group stops early. */
export function LooksPattern({ looks, className }: { looks: readonly Look[]; className?: string }) {
  const groups: Look[][] = [];
  for (let i = 0; i < looks.length; i += 4) groups.push(looks.slice(i, i + 4));
  return (
    <div className={cx("space-y-s6", className)}>
      {groups.map((group) => (
        <ul key={group[0].slug} className="grid gap-s6 md:grid-cols-2 lg:grid-cols-12">
          {group.length === 1 ? (
            <li className="md:col-span-2 lg:col-span-12">
              <LookCard look={group[0]} variant="solo" />
            </li>
          ) : (
            group.map((look, i) => (
              <li
                key={look.slug}
                className={cx(
                  i === 0 && cx("lg:col-span-7 lg:col-start-1 lg:row-start-1", group.length > 2 && "lg:row-span-2"),
                  i === 1 && "lg:col-span-5 lg:col-start-8 lg:row-start-1",
                  i === 2 && "lg:col-span-5 lg:col-start-8 lg:row-start-2",
                  i === 3 && "lg:col-span-12 lg:row-start-3",
                )}
              >
                <LookCard look={look} variant={i === 0 ? "tall" : i === 3 ? "wide" : "stacked"} className="h-full" />
              </li>
            ))
          )}
        </ul>
      ))}
    </div>
  );
}
