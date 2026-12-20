import type { ReactNode } from "react";
import { cx } from "../../lib/cx";
import { Arch } from "../motifs/Arch";
import { KasuCoin } from "../motifs/KasuCoin";
import { Kolam } from "../motifs/Kolam";
import { Mango } from "../motifs/Mango";

// Empty states (design 1.10): an Arch outline holding a motif, a heading, one line and the next
// steps. Never a bare "nothing here".

const MOTIF = { coin: KasuCoin, mango: Mango, kolam: Kolam } as const;

interface EmptyStateProps {
  motif?: keyof typeof MOTIF;
  tone?: "light" | "dark";
  title: string;
  body?: string;
  /** The heading level that fits the page's outline. */
  as?: "h2" | "h3";
  actions?: ReactNode;
  className?: string;
}

export function EmptyState({ motif = "coin", tone = "light", title, body, as: Heading = "h2", actions, className }: EmptyStateProps) {
  const Motif = MOTIF[motif];
  const motifTone = tone === "dark" ? "gold" : "ink";
  return (
    <div className={cx("flex flex-col items-center text-center", className)}>
      <div className="relative w-[112px]">
        <Arch size={112} tone={motifTone} />
        <span className="absolute inset-x-0 bottom-[22%] flex justify-center">
          <Motif size={motif === "kolam" ? 44 : 40} tone={motifTone} />
        </span>
      </div>
      <Heading className={cx("t-heading mt-s6", tone === "dark" ? "text-ivory" : "text-ink")}>{title}</Heading>
      {body && <p className={cx("t-body mt-s3 max-w-[34ch]", tone === "dark" ? "text-cream-2" : "text-ink-2")}>{body}</p>}
      {actions && <div className="mt-s7 flex flex-wrap justify-center gap-s3">{actions}</div>}
    </div>
  );
}
