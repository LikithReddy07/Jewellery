import { Skeleton } from "../ui/Skeleton";

// The Suspense fallback while a page's chunk loads (design 3.2, 10.1). Each kind keeps the shape
// of its page, so the swap barely moves anything: a noir band over an ivory grid for catalogue
// pages, the hero for home, the photo and details for a piece, and a plain ivory page.

export type SkeletonKind = "home" | "band" | "piece" | "plain";

function CardGrid() {
  return (
    <div className="grid grid-cols-2 gap-s3 md:grid-cols-3 lg:grid-cols-4 lg:gap-s6">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className={i > 1 ? "hidden md:block" : undefined}>
          <Skeleton className="arch aspect-[4/5] w-full" />
          <Skeleton className="mt-s4 h-3 w-16 rounded-pill" />
          <Skeleton className="mt-s3 h-5 w-4/5 rounded-pill" />
          <Skeleton className="mt-s3 h-4 w-1/2 rounded-pill" />
        </div>
      ))}
    </div>
  );
}

export function PageSkeleton({ kind }: { kind: SkeletonKind }) {
  if (kind === "home") {
    // The lamp hero's own grid (.hero-*), so the eyebrow, the window and the headline sit where the
    // page will put them: stacked and centred on phones, text beside the window on laptops.
    return (
      <div aria-hidden="true" className="hero surface-noir">
        <div className="wrap hero-body">
          <div className="hero-main">
            <Skeleton tone="dark" className="hero-eyebrow h-3 w-48 rounded-pill" />
            <div className="hero-shrine">
              <Skeleton tone="dark" className="arch block aspect-[4/5] w-full" />
            </div>
            <div className="hero-title-box">
              <div className="hero-title flex flex-col items-center gap-[0.12em] lg:items-start">
                <Skeleton tone="dark" className="h-[0.8em] w-[2.4em] rounded-card" />
                <Skeleton tone="dark" className="h-[0.8em] w-[4.1em] rounded-card" />
                <Skeleton tone="dark" className="h-[0.8em] w-[3.9em] rounded-card" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
  if (kind === "piece") {
    // The piece page's own layout classes: the full-bleed slide below 1024px (centred and capped on
    // tablets), the framed stage on laptops.
    return (
      <div aria-hidden="true" className="surface-ivory">
        <div className="wrap piece-layout">
          <div className="piece-gallery-col">
            <div className="piece-rail lg:hidden">
              <div className="piece-rail-slide">
                <Skeleton className="arch block aspect-[4/5] w-full" />
              </div>
            </div>
            <div className="piece-stage hidden lg:block">
              <div className="framed-tight">
                <Skeleton className="arch block aspect-[4/5] w-full" />
              </div>
            </div>
          </div>
          <div className="piece-details-col">
            <Skeleton className="h-3 w-24 rounded-pill" />
            <Skeleton className="mt-s5 h-12 w-4/5 rounded-card" />
            <Skeleton className="mt-s4 h-6 w-1/2 rounded-pill" />
            <Skeleton className="mt-s6 h-[132px] w-full rounded-card" />
            <Skeleton className="mt-s6 h-14 w-full rounded-pill" />
          </div>
        </div>
      </div>
    );
  }
  if (kind === "plain") {
    return (
      <div aria-hidden="true" className="surface-ivory">
        <div className="wrap py-s12 lg:py-s13">
          <Skeleton className="h-3 w-24 rounded-pill" />
          <Skeleton className="mt-s5 h-12 w-2/3 rounded-card" />
          <Skeleton className="mt-s6 h-5 w-full max-w-xl rounded-pill" />
          <Skeleton className="mt-s3 h-5 w-5/6 max-w-lg rounded-pill" />
        </div>
      </div>
    );
  }
  return (
    <div aria-hidden="true">
      <div className="surface-noir">
        <div className="wrap py-s11 lg:py-s13">
          <Skeleton tone="dark" className="h-3 w-28 rounded-pill" />
          <Skeleton tone="dark" className="mt-s5 h-12 w-2/3 rounded-card lg:h-20" />
          <Skeleton tone="dark" className="mt-s5 h-5 w-full max-w-xl rounded-pill" />
        </div>
      </div>
      <div className="surface-ivory">
        <div className="wrap py-s10 lg:py-s12">
          <CardGrid />
        </div>
      </div>
    </div>
  );
}
