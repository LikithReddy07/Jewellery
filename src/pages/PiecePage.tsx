import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router";
import { catalog, collectionBySlug, pieceBySlug } from "../config/catalog";
import { ArchRow } from "../components/motifs/ArchRow";
import { CompleteTheLook, MoreFromCollection } from "../components/piece/CompleteTheLook";
import { Gallery } from "../components/piece/Gallery";
import { PieceDetails } from "../components/piece/PieceDetails";
import { StickyBookBar } from "../components/piece/StickyBookBar";
import { completeTheLook, moreFromCollection } from "../lib/filters";
import { useUi } from "../state/ui-context";
import NotFoundPage from "./NotFoundPage";

// One piece (design 1.10 Piece). On ivory: the gallery and the details, side by side on laptops
// (columns 1–7 and 8–12) and stacked below 1024px, where the gallery runs the full width under the
// header. Then "Complete the look" in a noir band and "More from {collection}" on ivory (2.4), and
// on phones and tablets the sticky booking bar on the tab bar. The zoom gallery is its own chunk,
// fetched when the browser is idle or on the first sign it is wanted.

const ZOOM = "gallery";

const loadZoom = () => import("../components/piece/ZoomGallery");
const LazyZoomGallery = lazy(loadZoom);

export default function PiecePage() {
  const { slug = "" } = useParams();
  const piece = pieceBySlug(slug);
  const { openOverlay } = useUi();
  const complete = useMemo(() => (piece ? completeTheLook(piece, catalog) : []), [piece]);
  const more = useMemo(() => (piece ? moreFromCollection(piece, catalog, complete) : []), [piece, complete]);
  const [zoomMounted, setZoomMounted] = useState(false);
  const [zoomStart, setZoomStart] = useState(0);

  const prefetchZoom = useCallback(() => {
    loadZoom().catch(() => undefined);
  }, []);
  useEffect(() => {
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(prefetchZoom, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const t = window.setTimeout(prefetchZoom, 1500);
    return () => window.clearTimeout(t);
  }, [prefetchZoom]);

  if (!piece) return <NotFoundPage />;
  const collection = collectionBySlug(piece.collection);

  const openZoom = (start: number) => {
    setZoomStart(start);
    setZoomMounted(true);
    // A failed load opens nothing; the photo stays where it was.
    loadZoom().then(
      () => openOverlay({ name: ZOOM, kind: "base" }),
      () => undefined,
    );
  };

  return (
    <>
      <section data-surface="light" className="surface-ivory relative">
        <div className="wrap piece-layout">
          <div className="piece-gallery-col">
            <Gallery piece={piece} label={collection?.name} onZoom={openZoom} onIntent={prefetchZoom} />
          </div>
          <PieceDetails piece={piece} collection={collection} />
        </div>
        {complete.length > 0 && <ArchRow surface="noir" className="absolute inset-x-0 bottom-0" />}
      </section>

      {complete.length > 0 && <CompleteTheLook piece={piece} pieces={complete} intoIvory={more.length > 0} />}
      {more.length > 0 && collection && <MoreFromCollection collection={collection} pieces={more} afterDetails={complete.length === 0} />}

      <StickyBookBar piece={piece} />
      {zoomMounted && (
        <Suspense fallback={null}>
          <LazyZoomGallery name={ZOOM} piece={piece} start={zoomStart} />
        </Suspense>
      )}
    </>
  );
}
