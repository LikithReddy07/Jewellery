import { useLayoutEffect, useRef } from "react";
import { pieceByCode } from "../config/catalog";
import { gridColumns } from "../components/catalogue/grid-layout";
import { PieceGrid } from "../components/catalogue/PieceGrid";
import { HeaderBand } from "../components/layout/HeaderBand";
import { Button, ButtonLink } from "../components/ui/Button";
import { EmptyState } from "../components/ui/EmptyState";
import { IconCheck, IconPlus } from "../components/ui/icons";
import { copy, plural } from "../lib/copy";
import { useBag } from "../state/bag-context";
import type { SaveResult } from "../state/saved-store";
import { useSaved } from "../state/saved-context";
import { useUi } from "../state/ui-context";

// Saved pieces (design 1.10 Saved): an ivory grid of piece cards in the order they were saved,
// with "Add all to bag" in the header band. Empty: a Mango outline and saved.empty. Unsaving a card
// here removes it from the grid, so focus moves to the heart of the card that takes its place.

export default function SavedPage() {
  const saved = useSaved();
  const bag = useBag();
  const { flyToBag, openBag } = useUi();
  const grid = useRef<HTMLDivElement>(null);
  const addAll = useRef<HTMLButtonElement>(null);
  const pieces = saved.codes.flatMap((code) => pieceByCode(code) ?? []);
  const free = pieces.filter((p) => p.available).map((p) => p.code);
  const missing = free.filter((code) => !bag.has(code));

  const pendingFocus = useRef<number | null>(null);
  const onToggleSaved = (code: string, result: SaveResult) => {
    if (result === "removed") pendingFocus.current = pieces.findIndex((p) => p.code === code);
  };
  useLayoutEffect(() => {
    const i = pendingFocus.current;
    if (i === null) return;
    pendingFocus.current = null;
    const hearts = grid.current ? Array.from(grid.current.querySelectorAll<HTMLButtonElement>("[data-heart]")) : [];
    const target = hearts[Math.min(i, hearts.length - 1)] ?? document.querySelector<HTMLElement>("#main h1");
    target?.focus();
  }, [pieces.length]);

  return (
    <>
      <HeaderBand title={copy.nav.saved} sub={pieces.length > 0 ? plural(pieces.length, ...copy.pieces.count) : undefined}>
        {free.length > 0 &&
          (missing.length > 0 ? (
            <Button
              ref={addAll}
              icon={<IconPlus size={20} />}
              onClick={() => {
                // Up to 6 coins fly from the button, with one announcement (design 7.2 moment 6).
                const added = bag.addMany(free);
                if (added > 0) flyToBag(addAll.current, { count: added, toast: plural(added, ...copy.toasts.addedMany) });
              }}
            >
              {copy.saved.addAll}
            </Button>
          ) : (
            <Button icon={<IconCheck size={20} />} onClick={() => openBag()}>
              {copy.piece.inBag}
            </Button>
          ))}
      </HeaderBand>
      <section data-surface="light" className="surface-ivory">
        <div ref={grid} className="wrap pb-s12 pt-s11 lg:pb-s13 lg:pt-s12">
          {pieces.length > 0 ? (
            <PieceGrid pieces={pieces} columns={gridColumns(pieces.length)} onToggleSaved={onToggleSaved} />
          ) : (
            <EmptyState
              motif="mango"
              className="py-s6"
              title={copy.saved.empty.title}
              body={copy.saved.empty.body}
              actions={
                <>
                  <ButtonLink to="/occasions/" surface="light">
                    {copy.actions.shopByOccasion}
                  </ButtonLink>
                  <ButtonLink to="/collections/" surface="light" variant="secondary">
                    {copy.actions.seeCollections}
                  </ButtonLink>
                </>
              }
            />
          )}
        </div>
      </section>
    </>
  );
}
